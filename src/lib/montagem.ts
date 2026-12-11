export interface Montagem { largura: number; altura: number; celulas: number[]; feitos: number[] }

/** Marca todos os quadradinhos de uma cor entre os índices dados. */
export function marcarCor(feitos: Set<number>, celulas: number[], indices: number[], cor: number): Set<number> {
  const novo = new Set(feitos)
  indices.forEach(i => celulas[i] === cor && novo.add(i))
  return novo
}

export function progresso(celulas: number[], feitos: Set<number>) {
  let total = 0, n = 0
  celulas.forEach((v, i) => { if (v >= 0) { total++; if (feitos.has(i)) n++ } })
  return { feitos: n, total }
}

/** É a mesma peça se o tamanho bate e pelo menos 90% dos quadradinhos são iguais. */
const mesma = (m: Montagem, largura: number, altura: number, celulas: number[]) =>
  m.largura === largura && m.altura === altura && celulas.filter((v, i) => m.celulas[i] === v).length >= celulas.length * 0.9

export function acharMontagem(lista: Montagem[], largura: number, altura: number, celulas: number[]): Set<number> {
  const m = lista.find(x => mesma(x, largura, altura, celulas))
  // quadradinho que mudou de cor precisa ser colocado de novo
  return new Set(m?.feitos.filter(i => m.celulas[i] === celulas[i]))
}

export function guardarMontagem(lista: Montagem[], largura: number, altura: number, celulas: number[], feitos: Set<number>): Montagem[] {
  const outras = lista.filter(x => !mesma(x, largura, altura, celulas))
  return [{ largura, altura, celulas, feitos: [...feitos] }, ...outras].slice(0, 10)
}
