import { placa, type Bead } from './preco'

export interface Placa {
  linha: number
  coluna: number
  x0: number
  y0: number
  largura: number
  altura: number
  /** posição de cada quadradinho desta placa no molde inteiro */
  indices: number[]
  celulas: number[]
  total: number
}

/** Corta o molde no tamanho da placa. Placas sem nenhum bead ficam de fora. */
export function dividirPlacas(largura: number, altura: number, celulas: number[], bead: Bead): Placa[] {
  const lado = placa(bead)
  const lista: Placa[] = []
  for (let y0 = 0; y0 < altura; y0 += lado)
    for (let x0 = 0; x0 < largura; x0 += lado) {
      const w = Math.min(lado, largura - x0), h = Math.min(lado, altura - y0)
      const indices = Array.from({ length: w * h }, (_, k) => (y0 + Math.floor(k / w)) * largura + x0 + (k % w))
      const parte = indices.map(i => celulas[i])
      const total = parte.filter(v => v >= 0).length
      if (total) lista.push({ linha: y0 / lado + 1, coluna: x0 / lado + 1, x0, y0, largura: w, altura: h, indices, celulas: parte, total })
    }
  return lista
}
