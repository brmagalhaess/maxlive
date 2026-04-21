const https = require('https');

const SQL = `
DROP TABLE IF EXISTS public.sessions;
DROP TABLE IF EXISTS public.leaderboard;

CREATE TABLE public.sessions (
  player_id   TEXT PRIMARY KEY,
  player_name TEXT NOT NULL,
  x           FLOAT DEFAULT 1500,
  y           FLOAT DEFAULT 1500,
  angle       FLOAT DEFAULT 0,
  level       INTEGER DEFAULT 1,
  total_xp    INTEGER DEFAULT 0,
  health      FLOAT DEFAULT 200,
  max_health  FLOAT DEFAULT 200,
  ship_class  TEXT DEFAULT 'base',
  last_seen   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY sessions_public ON public.sessions FOR ALL TO anon USING (true) WITH CHECK (true);

CREATE TABLE public.leaderboard (
  player_name TEXT PRIMARY KEY,
  total_xp    INTEGER DEFAULT 0,
  best_level  INTEGER DEFAULT 1,
  played_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.leaderboard ENABLE ROW LEVEL SECURITY;
CREATE POLICY lb_public ON public.leaderboard FOR ALL TO anon USING (true) WITH CHECK (true);
`;

// Use Supabase's built-in SQL endpoint
const body = JSON.stringify({ query: SQL });
const ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlxZmtzbXVua2RnY3FwcWR2Y2ZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjQ5MjksImV4cCI6MjA5MjIwMDkyOX0.gR0gWCG44i57HSQnK2Pfvvzk_jBpyo8ECu-vxK2mKEs';

const options = {
  hostname: 'yqfksmunkdgcqpqdvcff.supabase.co',
  path: '/rest/v1/rpc/exec_sql',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'apikey': ANON_KEY,
    'Authorization': 'Bearer ' + ANON_KEY,
    'Content-Length': Buffer.byteLength(body)
  }
};

const req = https.request(options, (res) => {
  let d = '';
  res.on('data', (chunk) => d += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Body:', d);
  });
});

req.on('error', (e) => console.error('Error:', e.message));
req.write(body);
req.end();
