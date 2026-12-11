import { idLocal } from './auth'
import { supabase } from './supabase'
import type { Tabelas } from './tipos'

/** Único lugar que sabe ONDE os dados ficam: navegador ou Supabase. */
/** Avisa as outras telas que uma tabela mudou. */
export const MUDOU = 'hama:mudou'
const avisar = () => window.dispatchEvent(new Event(MUDOU))
const chave = (t: keyof Tabelas) => {
  const id = idLocal()
  if (!id) throw new Error('Entre na sua conta primeiro.')
  return `hama:${id}:${t}`
}

function ler<T extends keyof Tabelas>(t: T): Tabelas[T][] {
  const k = chave(t)
  try { return JSON.parse(localStorage.getItem(k) ?? '[]') } catch { return [] }
}
function gravar<T extends keyof Tabelas>(t: T, itens: Tabelas[T][]) {
  const k = chave(t)
  try { localStorage.setItem(k, JSON.stringify(itens)) }
  catch { throw new Error('O navegador não deixou salvar (armazenamento cheio ou bloqueado).') }
}

export async function listar<T extends keyof Tabelas>(t: T): Promise<Tabelas[T][]> {
  if (!supabase) return ler(t)
  const { data, error } = await supabase.from(t).select('*').order('criado_em', { ascending: false })
  if (error) throw new Error(error.message)
  return data as Tabelas[T][]
}

/** Sem id cria; com id atualiza. */
export async function salvar<T extends keyof Tabelas>(t: T, item: Omit<Tabelas[T], 'id'> & { id?: string }): Promise<void> {
  if (!supabase) {
    const itens = ler(t)
    const novo = { ...item, id: item.id ?? crypto.randomUUID() } as Tabelas[T]
    gravar(t, item.id ? itens.map(i => (i.id === item.id ? novo : i)) : [novo, ...itens])
    avisar()
    return
  }
  const { error } = item.id
    ? await supabase.from(t).update(item as never).eq('id', item.id)
    : await supabase.from(t).insert(item as never)
  if (error) throw new Error(error.message)
  avisar()
}

export async function remover(t: keyof Tabelas, id: string): Promise<void> {
  if (!supabase) { gravar(t, ler(t).filter(i => i.id !== id)); avisar(); return }
  const { error } = await supabase.from(t).delete().eq('id', id)
  if (error) throw new Error(error.message)
  avisar()
}
