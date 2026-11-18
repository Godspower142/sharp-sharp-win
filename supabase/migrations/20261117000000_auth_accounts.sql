-- ==============================================================================
-- Sharp Sharp Wins: Step 1 Auth & Accounts Migration
-- ==============================================================================

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (
    char_length(display_name) >= 3 AND
    char_length(display_name) <= 20 AND
    display_name ~ '^[a-zA-Z0-9 _-]+$'
  ),
  role text NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

-- Index columns used in where/join
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- Enable RLS on profiles (deny by default)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Players can only select their own profile
CREATE POLICY "Players can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Players can update ONLY their own profile row (restricted by trigger to display_name/last_seen_at)
CREATE POLICY "Players can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Trigger: Prevent changing role or id
CREATE OR REPLACE FUNCTION public.prevent_profile_role_or_id_change()
RETURNS trigger AS $$
BEGIN
  IF OLD.id IS DISTINCT FROM NEW.id THEN
    RAISE EXCEPTION 'Changing profile id is strictly forbidden';
  END IF;

  IF OLD.role IS DISTINCT FROM NEW.role THEN
    -- Only service role / superuser can change role
    IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
      RAISE EXCEPTION 'Modifying player role is strictly forbidden';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_or_id_change ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_or_id_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_or_id_change();

-- Trigger: Automatically create public.profiles row on auth.users sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  default_name text;
  assigned_role text;
BEGIN
  default_name := 'Player' || lpad((floor(random() * 9000) + 1000)::text, 4, '0');

  -- Role is read ONLY from raw_app_meta_data, never user_metadata
  IF (NEW.raw_app_meta_data->>'role') = 'admin' THEN
    assigned_role := 'admin';
  ELSE
    assigned_role := 'player';
  END IF;

  INSERT INTO public.profiles (id, display_name, role, created_at, last_seen_at)
  VALUES (NEW.id, default_name, assigned_role, now(), now())
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ==============================================================================
-- 2. Rate Limits Table & Atomic SQL Function
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  lock_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON public.rate_limits(window_start);
CREATE INDEX IF NOT EXISTS idx_rate_limits_updated ON public.rate_limits(updated_at);

-- RLS: Enabled with NO policies -> Server-only (accessible only via service role)
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Atomic SQL Function: check_rate_limit
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_max int,
  p_window_seconds int,
  p_lock_seconds int DEFAULT 0
)
RETURNS jsonb AS $$
DECLARE
  v_now timestamptz := now();
  v_rec record;
  v_retry_after int := 0;
  v_current_lock_sec int := 0;
BEGIN
  -- Periodic cleanup of stale records older than 24 hours
  DELETE FROM public.rate_limits
  WHERE updated_at < (v_now - interval '24 hours');

  SELECT * INTO v_rec FROM public.rate_limits WHERE key = p_key FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.rate_limits (key, count, window_start, locked_until, lock_count, updated_at)
    VALUES (p_key, 1, v_now, NULL, 0, v_now);

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', p_max - 1,
      'locked', false,
      'retry_after_seconds', 0
    );
  END IF;

  -- 1. Check if locked
  IF v_rec.locked_until IS NOT NULL AND v_rec.locked_until > v_now THEN
    v_retry_after := CEIL(EXTRACT(EPOCH FROM (v_rec.locked_until - v_now)));
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'locked', true,
      'retry_after_seconds', v_retry_after
    );
  END IF;

  -- 2. Check if current rate window has expired
  IF v_now - v_rec.window_start > (p_window_seconds || ' seconds')::interval THEN
    UPDATE public.rate_limits
    SET count = 1,
        window_start = v_now,
        locked_until = NULL,
        updated_at = v_now
    WHERE key = p_key;

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', p_max - 1,
      'locked', false,
      'retry_after_seconds', 0
    );
  END IF;

  -- 3. Within window: check count
  IF v_rec.count < p_max THEN
    UPDATE public.rate_limits
    SET count = v_rec.count + 1,
        updated_at = v_now
    WHERE key = p_key;

    RETURN jsonb_build_object(
      'allowed', true,
      'remaining', p_max - (v_rec.count + 1),
      'locked', false,
      'retry_after_seconds', 0
    );
  END IF;

  -- 4. Exceeded maximum: lock if requested with exponential back-off
  IF p_lock_seconds > 0 THEN
    v_current_lock_sec := p_lock_seconds * (2 ^ v_rec.lock_count);
    UPDATE public.rate_limits
    SET locked_until = v_now + (v_current_lock_sec || ' seconds')::interval,
        lock_count = v_rec.lock_count + 1,
        updated_at = v_now
    WHERE key = p_key;

    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'locked', true,
      'retry_after_seconds', v_current_lock_sec
    );
  END IF;

  -- Exceeded max without lock: retry after remainder of window
  v_retry_after := CEIL(EXTRACT(EPOCH FROM (v_rec.window_start + (p_window_seconds || ' seconds')::interval - v_now)));
  UPDATE public.rate_limits SET updated_at = v_now WHERE key = p_key;

  RETURN jsonb_build_object(
    'allowed', false,
    'remaining', 0,
    'locked', false,
    'retry_after_seconds', GREATEST(1, v_retry_after)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ==============================================================================
-- 3. Auth Events Table (Audit/Observability, No Raw PII)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.auth_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL,
  hashed_identifier text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_events_identifier ON public.auth_events(hashed_identifier, created_at);

-- RLS: Enabled with NO policies -> Server-only
ALTER TABLE public.auth_events ENABLE ROW LEVEL SECURITY;
