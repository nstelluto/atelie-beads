import { CORES, contarCores } from '../lib/cores'
import { combina, normalizar, type Filtro } from '../lib/busca'
import { cm } from '../lib/preco'
import { apagarContaLocal, idLocal } from './auth'
import { supabase } from './supabase'
import type { Peca, Perfil, Publicacao } from './tipos'

/** Perfil e galeria. Sem Supabase, funciona só neste navegador (para experimentar). */
export const POR_PAGINA = 24

const ler = <T,>(chave: string, padrao: T): T => {
  try { const s = localStorage.getItem(chave); return s ? (JSON.parse(s) as T) : padrao } catch { return padrao }
}
const gravar = (chave: string, valor: unknown) => {
  try { localStorage.setItem(chave, JSON.stringify(valor)) }
  catch { throw new Error('O navegador não deixou salvar (armazenamento cheio ou bloqueado).') }
}
/** Dados publicados por outras pessoas podem vir quebrados: só mostra o que é válido. */
const valida = (p: Publicacao) =>
  Array.isArray(p.celulas) && p.celulas.length === p.largura * p.altura &&
  p.celulas.every(v => Number.isInteger(v) && v >= -1 && v < CORES.length)
const falhar = (e: { message: string } | null) => { if (e) throw new Error(e.message) }

async function meuId(): Promise<string> {
  if (!supabase) {
    const id = idLocal()
    if (!id) throw new Error('Entre na sua conta primeiro.')
    return id
  }
  const { data } = await supabase.auth.getUser()
  if (!data.user) throw new Error('Entre na sua conta primeiro.')
  return data.user.id
}

export async function lerPerfil(): Promise<Perfil | null> {
  if (!supabase) return ler<Perfil | null>(`hama:${await meuId()}:perfil`, null)
  const { data, error } = await supabase.from('perfis').select('nome, bio').eq('id', await meuId()).maybeSingle()
  falhar(error)
  return data
}

export async function salvarPerfil(p: Perfil): Promise<void> {
  if (!supabase) return gravar(`hama:${await meuId()}:perfil`, p)
  const id = await meuId()
  const atual = await lerPerfil()
  const { error } = atual ? await supabase.from('perfis').update(p).eq('id', id) : await supabase.from('perfis').insert({ id, ...p })
  falhar(error)
}

export async function publicar(peca: Peca, mostrarImagem: boolean): Promise<void> {
  const perfil = await lerPerfil()
  if (!perfil) throw new Error('Preencha seu nome na aba Perfil antes de publicar.')
  const etiquetas = peca.etiquetas ?? []
  const nova = {
    peca_id: peca.id,
    titulo: peca.nome,
    etiquetas,
    busca: normalizar([peca.nome, ...etiquetas].join(' ')),
    bead: peca.bead,
    largura: peca.largura,
    altura: peca.altura,
    maior_cm: cm(Math.max(peca.largura, peca.altura), peca.bead),
    celulas: peca.celulas,
    total: peca.total,
    cores: contarCores(peca.celulas).map(([i]) => CORES[i].codigo),
    imagem: mostrarImagem ? peca.imagem ?? null : null,
  }
  if (!supabase) {
    const todas = ler<Publicacao[]>('hama:galeria', [])
    gravar('hama:galeria', [{ ...nova, id: crypto.randomUUID(), user_id: await meuId(), autor: perfil.nome }, ...todas.filter(p => p.peca_id !== peca.id)])
    return
  }
  const { error } = await supabase.from('publicacoes').insert({ ...nova, user_id: await meuId() })
  falhar(error)
}

export async function despublicar(pecaId: string): Promise<void> {
  if (!supabase) return gravar('hama:galeria', ler<Publicacao[]>('hama:galeria', []).filter(p => p.peca_id !== pecaId))
  const { error } = await supabase.from('publicacoes').delete().eq('peca_id', pecaId)
  falhar(error)
}

export async function pecasPublicadas(): Promise<Set<string>> {
  if (!supabase) {
    const id = await meuId()
    return new Set(ler<Publicacao[]>('hama:galeria', []).filter(p => p.user_id === id).map(p => p.peca_id))
  }
  const { data, error } = await supabase.from('publicacoes').select('peca_id').eq('user_id', await meuId())
  falhar(error)
  return new Set((data ?? []).map(p => p.peca_id as string))
}

export async function buscarGaleria(f: Filtro, pagina: number): Promise<{ itens: Publicacao[]; temMais: boolean }> {
  const inicio = pagina * POR_PAGINA
  if (!supabase) {
    const achadas = ler<Publicacao[]>('hama:galeria', []).filter(p => combina(p, f))
    return { itens: achadas.slice(inicio, inicio + POR_PAGINA), temMais: achadas.length > inicio + POR_PAGINA }
  }
  let q = supabase.from('publicacoes').select('*, perfis(nome)').order('criado_em', { ascending: false })
  for (const palavra of normalizar(f.texto).split(/\s+/).filter(Boolean)) q = q.ilike('busca', `%${palavra.replace(/[\\%_]/g, '\\$&')}%`)
  if (f.bead) q = q.eq('bead', f.bead)
  if (f.cor) q = q.contains('cores', [f.cor])
  if (f.maxCm) q = q.lte('maior_cm', f.maxCm)
  // pede um a mais para saber se existe próxima página
  const { data, error } = await q.range(inicio, inicio + POR_PAGINA)
  falhar(error)
  const linhas = (data ?? []) as (Publicacao & { perfis: { nome: string } | null })[]
  return { itens: linhas.slice(0, POR_PAGINA).filter(valida).map(l => ({ ...l, autor: l.perfis?.nome ?? 'Anônimo' })), temMais: linhas.length > POR_PAGINA }
}

export async function denunciar(publicacaoId: string, motivo: string): Promise<void> {
  if (!supabase) return
  const { error } = await supabase.from('denuncias').insert({ publicacao_id: publicacaoId, motivo, user_id: await meuId() })
  if (error?.code === '23505') throw new Error('Você já denunciou esta publicação.')
  falhar(error)
}

/** Apaga arquivos e depois a conta; o banco remove o resto em cascata. */
export async function excluirConta(): Promise<void> {
  if (!supabase) return apagarContaLocal()
  const id = await meuId()
  for (;;) {
    const { data, error } = await supabase.storage.from('imagens').list(id, { limit: 100 })
    falhar(error)
    if (!data?.length) break
    const apagados = await supabase.storage.from('imagens').remove(data.map(a => `${id}/${a.name}`))
    falhar(apagados.error)
    if (!apagados.data?.length) throw new Error('Não consegui apagar suas imagens. A conta não foi excluída.')
  }
  const { error } = await supabase.rpc('excluir_minha_conta')
  falhar(error)
  await supabase.auth.signOut({ scope: 'local' })
}
