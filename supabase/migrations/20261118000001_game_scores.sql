-- ==============================================================================
-- Sharp Sharp Wins: Step 2 — Game Scores Table
-- Run this in your Supabase SQL Editor or via supabase db push
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.game_scores (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id     text        NOT NULL,
  score       int         NOT NULL CHECK (score >= 0),
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Index for fast leaderboard queries
CREATE INDEX IF NOT EXISTS idx_game_scores_game_created ON public.game_scores(game_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_game_scores_user        ON public.game_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_game_scores_score       ON public.game_scores(score DESC);

-- Enable Row-Level Security
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;

-- Players can insert their own scores
CREATE POLICY "Players can insert own scores"
  ON public.game_scores
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Players can read their own scores
CREATE POLICY "Players can read own scores"
  ON public.game_scores
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Leaderboard: anyone authenticated can read all scores (display_name join happens server-side via service role)
-- We expose only aggregated data — the API route uses service role to join profiles
-- No DELETE or UPDATE policies — scores are immutable once submitted
