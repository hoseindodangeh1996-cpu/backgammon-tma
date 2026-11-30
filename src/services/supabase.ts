import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null when the keys are missing — the app then falls back to the bot. */
export const supabase =
  url && key
    ? createClient(url, key, {
        realtime: { params: { eventsPerSecond: 10 } },
      })
    : null;

export const isOnlineAvailable = supabase !== null;
