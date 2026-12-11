import { CARTEIRA_NOVA, gastar, type Carteira } from '../lib/pontos'
import { idLocal } from './auth'
import { supabase } from './supabase'

/** Com Supabase, quem manda no saldo é o banco. Sem ele, é só demonstração neste navegador. */
export const DEMONSTRACAO = !supabase

const chave = () => {
  const id = idLocal()
  if (!id) throw new Error('Entre na sua conta primeiro.')
  return `hama:${id}:pontos`
}
const ler = (): Carteira => {
  const k = chave()
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as Carteira) : CARTEIRA_NOVA } catch { return CARTEIRA_NOVA }
}
const gravar = (c: Carteira) => {
  const k = chave()
  try { localStorage.setItem(k, JSON.stringify(c)) }
  catch { throw new Error('O navegador não deixou salvar (armazenamento cheio ou bloqueado).') }
}

async function chamar<T>(funcao: string, args?: Record<string, string>): Promise<T> {
  const { data, error } = await supabase!.rpc(funcao, args)
  if (error) throw new Error(error.message)
  return data as T
}

export async function situacao(foto: string | null): Promise<{ saldo: number; liberada: boolean }> {
  if (!supabase) { const c = ler(); return { saldo: c.saldo, liberada: !!foto && c.fotos.includes(foto) } }
  const saldo = await chamar<number>('saldo_pontos')
  return { saldo, liberada: !!foto && (await chamar<boolean>('foto_liberada', { foto })) }
}

/** Libera a foto e devolve o saldo. Não cobra duas vezes pela mesma. */
export async function usarPonto(foto: string): Promise<number> {
  if (!supabase) { const c = gastar(ler(), foto); gravar(c); return c.saldo }
  return chamar<number>('usar_ponto', { foto })
}

/** Só na demonstração, para experimentar sem pagamento. */
export function pontosDeTeste(): number {
  if (!DEMONSTRACAO) throw new Error('Disponível só na demonstração.')
  const c = ler()
  gravar({ ...c, saldo: c.saldo + 4 })
  return c.saldo + 4
}
