import { CORES, distancia, hexParaRgb, lab, type RGB } from './cores'

/** diferença (ΔE ao quadrado) a partir da qual uma cor é claramente outra */
export const MUITO_DIFERENTE = 28 ** 2
const coresLab = CORES.map(c => lab(hexParaRgb(c.hex)))

/**
 * Como `distancia`, mas não deixa um tom que não é verde (cabelo castanho, pelo, sombra)
 * virar um bead esverdeado só porque a claridade bate.
 */
export function diferenca(lida: ReturnType<typeof lab>, bead: ReturnType<typeof lab>): number {
  const verde = lida[1] > -4 ? Math.max(0, lida[1] - bead[1] - 5) : 0
  // cabelo azul-escuro (ou castanho bem escuro) quase não tem luz, mas tem cor: sem isto viraria preto
  const croma = Math.hypot(lida[1], lida[2])
  const vista: typeof lida = lida[0] < 22 && croma > 6.5 ? [Math.max(lida[0], 20), lida[1] * 1.3, lida[2] * 1.3] : lida
  return distancia(vista, bead) + (verde * 3) ** 2
}

/** Escolhe, de uma vez, o conjunto de cores que deixa a imagem inteira mais parecida. */
export function escolherCores(lidas: (RGB | null)[], permitidas: number[], max: number): number[] {
  if (permitidas.length <= max) return permitidas
  const grupos = new Map<number, [number, number, number, number]>()
  for (const p of lidas) {
    if (!p) continue
    const chave = ((p[0] >> 3) << 10) | ((p[1] >> 3) << 5) | (p[2] >> 3)
    const g = grupos.get(chave) ?? [0, 0, 0, 0]
    g[0]++; g[1] += p[0]; g[2] += p[1]; g[3] += p[2]
    grupos.set(chave, g)
  }
  const lista = [...grupos.values()]
  const erro = lista.map(([n, r, g, b]) => {
    const l = lab([r / n, g / n, b / n])
    return Float64Array.from(permitidas, i => diferenca(l, coresLab[i]))
  })
  const atual = new Float64Array(lista.length).fill(1e6)
  const escolhidas: number[] = []
  while (escolhidas.length < Math.min(max, permitidas.length)) {
    let melhor = -1, ganho = 0
    permitidas.forEach((_, j) => {
      let g = 0
      for (let k = 0; k < lista.length; k++) if (erro[k][j] < atual[k]) g += lista[k][0] * (atual[k] - erro[k][j])
      if (g > ganho) { ganho = g; melhor = j }
    })
    if (melhor < 0) break
    escolhidas.push(permitidas[melhor])
    for (let k = 0; k < lista.length; k++) atual[k] = Math.min(atual[k], erro[k][melhor])
  }
  if (!escolhidas.length) return [permitidas[0]]

  // Detalhe pequeno e muito diferente (brilho do olho, língua) pesa pouco na soma:
  // se algum ficou sem cor parecida, troca por ele a cor que menos faz falta.
  const col = new Map(permitidas.map((c, j) => [c, j]))
  const menor = (k: number, sem = -1) => escolhidas.reduce((m, c, i) => (i === sem ? m : Math.min(m, erro[k][col.get(c)!])), 1e6)
  const novas = new Set<number>()
  for (let vez = 0; vez < 3 && escolhidas.length > 2; vez++) {
    let pior = -1, quanto = MUITO_DIFERENTE
    for (let k = 0; k < lista.length; k++) { const e = menor(k); if (e > quanto) { quanto = e; pior = k } }
    if (pior < 0) break
    const entra = permitidas[erro[pior].indexOf(Math.min(...erro[pior]))]
    if (escolhidas.includes(entra)) break
    let sai = -1, custo = Infinity
    escolhidas.forEach((c, i) => {
      if (novas.has(c)) return
      let extra = 0
      for (let k = 0; k < lista.length; k++) extra += lista[k][0] * (menor(k, i) - menor(k))
      if (extra < custo) { custo = extra; sai = i }
    })
    if (sai < 0) break
    escolhidas[sai] = entra
    novas.add(entra)
  }
  return escolhidas
}
