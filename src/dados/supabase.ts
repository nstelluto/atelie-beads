import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_KEY

/** null enquanto o .env.local não estiver preenchido: aí o app salva no navegador. */
export const supabase = url && chave ? createClient(url, chave) : null
