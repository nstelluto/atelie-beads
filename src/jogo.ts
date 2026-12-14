import { useSyncExternalStore } from 'react'

export interface Missao { id: string; titulo: string; dica: string }

/** Passos que ensinam a usar o app. Cada um conta uma vez só. */
export const MISSOES: Missao[] = [
  { id: 'imagem', titulo: 'Enviar a sua imagem', dica: 'Toque em “Escolher imagem” e escolha um desenho ou uma foto.' },
  { id: 'tamanho', titulo: 'Mudar o tamanho ou o tipo de bead', dica: 'Troque entre Mini 2,6 mm e Midi 5 mm, ou digite a largura da peça.' },
  { id: 'baixar', titulo: 'Baixar o molde', dica: 'Use “Baixar molde (PNG)” ou “PDF em tamanho real”.' },
  { id: 'montar', titulo: 'Abrir o modo montagem', dica: 'O botão amarelo “Modo montagem” mostra uma cor por vez.' },
  { id: 'montagem-fim', titulo: 'Terminar de montar uma peça', dica: 'Marque todos os beads no modo montagem.' },
  { id: 'nome', titulo: 'Criar um nome personalizado', dica: 'Abra “Criar um nome personalizado” e escreva um nome.' },
  { id: 'foto', titulo: 'Transformar uma foto em molde', dica: 'Abra a aba Foto e envie uma foto de pet ou de pessoa.' },
  { id: 'cartao', titulo: 'Baixar o cartão de venda', dica: 'Abra “Cartão de venda para a cliente” e baixe a imagem.' },
  { id: 'salvar', titulo: 'Salvar uma peça neste aparelho', dica: 'Dê um nome e toque em “Salvar peça”.' },
]

export interface Estado { feitas: string[] }
export interface Ganho { missao: Missao }
interface Armazem { getItem(k: string): string | null; setItem(k: string, v: string): void }

const CHAVE = 'atelie:jogo'

/** Só valem os passos que existem de verdade: dado mexido no armazenamento do navegador é descartado. */
export function criarJogo(armazem?: Armazem) {
  const ler = (): string[] => {
    try {
      const x = JSON.parse(armazem?.getItem(CHAVE) ?? '{}')
      const ids: unknown[] = Array.isArray(x?.feitas) ? x.feitas : []
      return [...new Set(ids)].filter((id): id is string => typeof id === 'string' && MISSOES.some(m => m.id === id))
    } catch { return [] }
  }
  const feitas0 = ler()
  let estado: Estado = { feitas: feitas0 }
  const ouvintes = new Set<() => void>(), ganhos = new Set<(g: Ganho) => void>()

  return {
    ver: () => estado,
    assinar(f: () => void) { ouvintes.add(f); return () => void ouvintes.delete(f) },
    aoGanhar(f: (g: Ganho) => void) { ganhos.add(f); return () => void ganhos.delete(f) },
    ganhar(id: string): Ganho | null {
      const missao = MISSOES.find(m => m.id === id)
      if (!missao || estado.feitas.includes(id)) return null
      const feitas = [...estado.feitas, id]
      estado = { feitas }
      try { armazem?.setItem(CHAVE, JSON.stringify({ feitas })) } catch { /* sem armazenamento: vale só nesta visita */ }
      const ganho: Ganho = { missao }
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
