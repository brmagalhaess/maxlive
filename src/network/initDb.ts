import { supabase } from '../network/supabase';

/** Run once on app start to ensure DB tables exist */
export async function initDatabase() {
  // Create sessions table if not exists (using RPC or raw SQL via Supabase management API)
  // Since we can't run DDL directly from anon key, we use the existing tables
  // This function verifies connectivity

  try {
    // Try to read from sessions — if table doesn't exist, we'll get an error
    const { error: sessionError } = await supabase
      .from('sessions')
      .select('player_id')
      .limit(1);

    if (sessionError && sessionError.code === '42P01') {
      console.warn('Table "sessions" does not exist. Please run migrations.');
    }

    // Try leaderboard table too
    const { error: lbError } = await supabase
      .from('leaderboard')
      .select('player_name')
      .limit(1);

    if (lbError && lbError.code === '42P01') {
      console.warn('Table "leaderboard" does not exist. Please run migrations.');
    }
  } catch (e) {
    console.error('DB init check failed:', e);
  }
}
