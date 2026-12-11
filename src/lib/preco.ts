export type Bead = '2.6' | '5'

export interface Custos {
  pacote: number
  porPacote: number
  acessorios: number
  embalagem: number
  hora: number
  porMinuto: number
  acabamento: number
  lucro: number
  taxa: number
  sobra: number
}

/** Valores de exemplo: troque pelos seus. */
export const CUSTOS_PADRAO: Record<Bead, Custos> = {
  '2.6': { pacote: 18, porPacote: 2000, acessorios: 1.5, embalagem: 1, hora: 12, porMinuto: 12, acabamento: 10, lucro: 50, taxa: 0, sobra: 10 },
  '5': { pacote: 15, porPacote: 1000, acessorios: 1.5, embalagem: 1, hora: 12, porMinuto: 20, acabamento: 10, lucro: 50, taxa: 0, sobra: 10 },
}

export const cm = (beads: number, bead: Bead) => (beads * Number(bead)) / 10
export const placa = (bead: Bead) => (bead === '5' ? 29 : 28)

export function calcularPreco(total: number, c: Custos) {
  const minutos = total / Math.max(1, c.porMinuto) + c.acabamento
  const beads = (total * (1 + c.sobra / 100) * c.pacote) / Math.max(1, c.porPacote)
  const maoDeObra = (minutos / 60) * c.hora
  const custo = beads + maoDeObra + c.acessorios + c.embalagem
  const taxa = Math.min(90, c.taxa) / 100
  const preco = (custo * (1 + c.lucro / 100)) / (1 - taxa)
  return { minutos, beads, maoDeObra, custo, preco, valorTaxa: preco * taxa, valorLucro: preco * (1 - taxa) - custo }
}

export const comSobra = (qtd: number, pecas: number, sobra: number) => Math.ceil((qtd * pecas * (100 + sobra)) / 100)

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const numero = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
