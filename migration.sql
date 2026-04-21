-- MaxLive.io - Migration SAFE (run no Supabase SQL Editor)
-- Esta versão não falha se as policies já existem

-- ── SESSIONS ──────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS public.sessions CASCADE;

CREATE TABLE public.sessions (
  player_id   TEXT PRIMARY KEY,
  player_name TEXT NOT NULL,
  x           FLOAT NOT NULL DEFAULT 2000,
  y           FLOAT NOT NULL DEFAULT 2000,
  angle       FLOAT NOT NULL DEFAULT 0,
  level       INTEGER NOT NULL DEFAULT 1,
  total_xp    INTEGER NOT NULL DEFAULT 0,
  health      FLOAT NOT NULL DEFAULT 200,
  max_health  FLOAT NOT NULL DEFAULT 200,
  ship_class  TEXT NOT NULL DEFAULT 'base',
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sessions_select" ON public.sessions FOR SELECT TO anon USING (true);
CREATE POLICY "sessions_insert" ON public.sessions FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "sessions_update" ON public.sessions FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "sessions_delete" ON public.sessions FOR DELETE TO anon USING (true);

-- Habilitar Realtime nesta tabela
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;

-- ── LEADERBOARD ───────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS public.leaderboard CASCADE;

CREATE TABLE public.leaderboard (
  player_name TEXT PRIMARY KEY,
  total_xp    INTEGER NOT NULL DEFAULT 0,
  best_level  INTEGER NOT NULL DEFAULT 1,
  played_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lb_select" ON public.leaderboard FOR SELECT TO anon USING (true);
CREATE POLICY "lb_insert" ON public.leaderboard FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "lb_update" ON public.leaderboard FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "lb_delete" ON public.leaderboard FOR DELETE TO anon USING (true);

-- ── VERIFY ────────────────────────────────────────────────────────────────────
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('sessions', 'leaderboard');
