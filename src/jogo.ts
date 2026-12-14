import { useSyncExternalStore } from 'react'

export interface Missao { id: string; titulo: string; dica: string; xp: number }

/** Passos que ensinam a usar o app. Cada um vale XP uma vez só. */
export const MISSOES: Missao[] = [
  { id: 'imagem', titulo: 'Enviar a sua imagem', dica: 'Toque em “Escolher imagem” e escolha um desenho ou uma foto.', xp: 10 },
  { id: 'tamanho', titulo: 'Mudar o tamanho ou o tipo de bead', dica: 'Troque entre Mini 2,6 mm e Midi 5 mm, ou digite a largura da peça.', xp: 10 },
  { id: 'baixar', titulo: 'Baixar o molde', dica: 'Use “Baixar molde (PNG)” ou “PDF em tamanho real”.', xp: 20 },
  { id: 'montar', titulo: 'Abrir o modo montagem', dica: 'O botão amarelo “Modo montagem” mostra uma cor por vez.', xp: 20 },
  { id: 'montagem-fim', titulo: 'Terminar de montar uma peça', dica: 'Marque todos os beads no modo montagem.', xp: 50 },
  { id: 'nome', titulo: 'Criar um nome personalizado', dica: 'Abra “Criar um nome personalizado” e escreva um nome.', xp: 10 },
  { id: 'foto', titulo: 'Transformar uma foto em molde', dica: 'Abra a aba Foto e envie uma foto de pet ou de pessoa.', xp: 30 },
  { id: 'cartao', titulo: 'Baixar o cartão de venda', dica: 'Abra “Cartão de venda para a cliente” e baixe a imagem.', xp: 20 },
  { id: 'salvar', titulo: 'Salvar uma peça na sua conta', dica: 'Entre na sua conta e toque em “Salvar peça”.', xp: 30 },
]

export const XP_POR_NIVEL = 100
export const nivelDe = (xp: number) => 1 + Math.floor(Math.max(0, xp) / XP_POR_NIVEL)
export const TITULOS = ['Iniciante', 'Aprendiz', 'Artesã', 'Mestre dos beads']
export const tituloDe = (nivel: number) => TITULOS[Math.min(nivel, TITULOS.length) - 1]

export function progressoNivel(xp: number) {
  const noNivel = Math.max(0, xp) % XP_POR_NIVEL
  return { nivel: nivelDe(xp), noNivel, falta: XP_POR_NIVEL - noNivel, pct: (noNivel / XP_POR_NIVEL) * 100 }
}

export interface Estado { xp: number; feitas: string[] }
export interface Ganho { missao: Missao; xp: number; nivel: number; subiu: boolean }
interface Armazem { getItem(k: string): string | null; setItem(k: string, v: string): void }

const CHAVE = 'atelie:jogo'
const xpDe = (feitas: string[]) => feitas.reduce((s, id) => s + (MISSOES.find(m => m.id === id)?.xp ?? 0), 0)

/** O XP sempre sai das missões cumpridas: um valor mexido no armazenamento do navegador não vale nada. */
export function criarJogo(armazem?: Armazem) {
  const ler = (): string[] => {
    try {
      const x = JSON.parse(armazem?.getItem(CHAVE) ?? '{}')
      const ids: unknown[] = Array.isArray(x?.feitas) ? x.feitas : []
      return [...new Set(ids)].filter((id): id is string => typeof id === 'string' && MISSOES.some(m => m.id === id))
    } catch { return [] }
  }
  const feitas0 = ler()
  let estado: Estado = { xp: xpDe(feitas0), feitas: feitas0 }
  const ouvintes = new Set<() => void>(), ganhos = new Set<(g: Ganho) => void>()

  return {
    ver: () => estado,
    assinar(f: () => void) { ouvintes.add(f); return () => void ouvintes.delete(f) },
    aoGanhar(f: (g: Ganho) => void) { ganhos.add(f); return () => void ganhos.delete(f) },
    ganhar(id: string): Ganho | null {
      const missao = MISSOES.find(m => m.id === id)
      if (!missao || estado.feitas.includes(id)) return null
      const antes = nivelDe(estado.xp)
      const feitas = [...estado.feitas, id]
      estado = { xp: xpDe(feitas), feitas }
      try { armazem?.setItem(CHAVE, JSON.stringify({ feitas })) } catch { /* sem armazenamento: vale só nesta visita */ }
      const ganho = { missao, xp: missao.xp, nivel: nivelDe(estado.xp), subiu: nivelDe(estado.xp) > antes }
      ouvintes.forEach(f => f())
      ganhos.forEach(f => f(ganho))
      return ganho
    },
  }
}

const guardado = (() => { try { return window.localStorage } catch { return undefined } })()
export const jogo = criarJogo(guardado)
export const ganhar = (id: string) => jogo.ganhar(id)
export const useJogo = () => useSyncExternalStore(jogo.assinar, jogo.ver)
