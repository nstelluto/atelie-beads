import type { Estoque } from '../dados/tipos'
import { CORES, contarCores } from './cores'
import type { Bead } from './preco'

/** O que muda no estoque depois de montar a peça (sem a sobra, que volta para o pote). */
export function darBaixa(itens: Estoque[], celulas: number[], bead: Bead, pecas: number) {
  const atualizados: Estoque[] = []
  const faltas: { codigo: string; quantidade: number }[] = []
  for (const [cor, n] of contarCores(celulas)) {
    const { codigo } = CORES[cor]
    const item = itens.find(i => i.codigo === codigo && i.bead === bead)
    const usa = n * pecas, tem = item?.quantidade ?? 0
    if (item) atualizados.push({ ...item, quantidade: Math.max(0, tem - usa) })
    if (usa > tem) faltas.push({ codigo, quantidade: usa - tem })
  }
  return { atualizados, faltas }
}
