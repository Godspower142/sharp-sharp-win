-- ==============================================================================
-- Supabase SQL Tests: Row Level Security & Profile Triggers Verification
-- ==============================================================================

BEGIN;

-- Setup test users in auth.users
INSERT INTO auth.users (id, email, raw_app_meta_data, raw_user_meta_data, is_super_admin, created_at, updated_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'userA@test.com', '{"provider":"email","providers":["email"]}', '{}', false, now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'userB@test.com', '{"provider":"email","providers":["email"]}', '{}', false, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Trigger creates profiles automatically. Verify they exist.
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111') = 1, 'User A profile must exist';
  ASSERT (SELECT count(*) FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222') = 1, 'User B profile must exist';
END $$;

-- 1. Test Anon access: anon cannot read any profiles
SET LOCAL ROLE anon;
SET LOCAL "request.jwt.claim.sub" = '';
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.profiles) = 0, 'Anon should see 0 profiles';
END $$;

-- 2. Test Anon access to rate_limits & auth_events (server-only)
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.rate_limits) = 0, 'Anon should see 0 rate_limits';
  ASSERT (SELECT count(*) FROM public.auth_events) = 0, 'Anon should see 0 auth_events';
END $$;

-- 3. Test User A access: User A can only read their own profile
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = '11111111-1111-1111-1111-111111111111';

DO $$
DECLARE
  v_count int;
BEGIN
  SELECT count(*) INTO v_count FROM public.profiles;
  ASSERT v_count = 1, 'User A should see exactly 1 profile (their own)';

  SELECT count(*) INTO v_count FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222';
  ASSERT v_count = 0, 'User A should NOT see User B profile';
END $$;

-- 4. User A cannot update User B's profile
UPDATE public.profiles SET display_name = 'HackedName' WHERE id = '22222222-2222-2222-2222-222222222222';
DO $$
BEGIN
  ASSERT (SELECT display_name FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222') != 'HackedName',
    'User A must not be able to update User B profile';
END $$;

-- 5. User A cannot delete User B's profile
DELETE FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222';
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.profiles WHERE id = '22222222-2222-2222-2222-222222222222') = 1,
    'User A must not be able to delete User B profile';
END $$;

-- 6. User A CAN update their own display_name
UPDATE public.profiles SET display_name = 'ValidName_1' WHERE id = '11111111-1111-1111-1111-111111111111';
DO $$
BEGIN
  ASSERT (SELECT display_name FROM public.profiles WHERE id = '11111111-1111-1111-1111-111111111111') = 'ValidName_1',
    'User A must be able to update their own display_name';
END $$;

-- 7. User A cannot modify their role (trigger blocked)
DO $$
DECLARE
  v_threw boolean := false;
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = '11111111-1111-1111-1111-111111111111';
  EXCEPTION WHEN OTHERS THEN
    v_threw := true;
  END;

  ASSERT v_threw = true, 'Trigger must prevent client changing role to admin';
END $$;

ROLLBACK;
