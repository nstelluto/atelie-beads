import type { Tabelas } from './tipos'

/** Único lugar que sabe ONDE os dados ficam: aqui, no próprio navegador. */
/** Avisa as outras telas que uma tabela mudou. */
export const MUDOU = 'hama:mudou'
const avisar = () => window.dispatchEvent(new Event(MUDOU))
const chave = (t: keyof Tabelas) => `hama:${t}`

function ler<T extends keyof Tabelas>(t: T): Tabelas[T][] {
  try { return JSON.parse(localStorage.getItem(chave(t)) ?? '[]') } catch { return [] }
}
function gravar<T extends keyof Tabelas>(t: T, itens: Tabelas[T][]) {
  try { localStorage.setItem(chave(t), JSON.stringify(itens)) }
  catch { throw new Error('O navegador não deixou salvar (armazenamento cheio ou bloqueado).') }
}

export async function listar<T extends keyof Tabelas>(t: T): Promise<Tabelas[T][]> {
  return ler(t)
}

/** Sem id cria; com id atualiza. */
export async function salvar<T extends keyof Tabelas>(t: T, item: Omit<Tabelas[T], 'id'> & { id?: string }): Promise<void> {
  const itens = ler(t)
  const novo = { ...item, id: item.id ?? crypto.randomUUID() } as Tabelas[T]
  gravar(t, item.id ? itens.map(i => (i.id === item.id ? novo : i)) : [novo, ...itens])
  avisar()
}

export async function remover(t: keyof Tabelas, id: string): Promise<void> {
  gravar(t, ler(t).filter(i => i.id !== id))
  avisar()
}
