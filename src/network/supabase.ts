import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://yqfksmunkdgcqpqdvcff.supabase.co';
export const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlxZmtzbXVua2RnY3FwcWR2Y2ZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjQ5MjksImV4cCI6MjA5MjIwMDkyOX0.gR0gWCG44i57HSQnK2Pfvvzk_jBpyo8ECu-vxK2mKEs';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
