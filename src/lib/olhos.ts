/** Olhos desenhados por cima do molde, no lugar que a pessoa tocar. */

export type TamanhoOlho = 'pequeno' | 'medio' | 'grande'
/** posição em fração da largura e da altura, para valer em qualquer tamanho de molde */
export interface Olho { x: number; y: number; tipo?: 'olho' | 'focinho' }

// o = contorno, i = íris, k = pupila, w = brilho, . = não mexe
const FORMAS: Record<TamanhoOlho, string[]> = {
  pequeno: ['.oo.', 'owio', 'oiko', '.oo.'],
  medio: ['.ooo.', 'owiio', 'oikio', 'oikio', '.ooo.'],
  grande: ['..ooo..', '.oiiio.', 'oiwkkio', 'oiikkio', 'oiikkio', '.oiiio.', '..ooo..'],
}

const FOCINHOS: Record<TamanhoOlho, string[]> = {
  pequeno: ['rrr', '.r.'],
  medio: ['rrrr', '.rr.'],
  grande: ['rrrrr', '.rrr.', '..r..'],
}

export function colocarOlhos(celulas: number[], largura: number, olhos: Olho[], tamanho: TamanhoOlho, cores: { iris: number; preto: number; branco: number; rosa?: number }): number[] {
  const altura = celulas.length / largura
  const saida = [...celulas]
  const cor: Record<string, number> = { o: cores.preto, k: cores.preto, i: cores.iris, w: cores.branco, r: cores.rosa ?? cores.iris }
  for (const olho of olhos) {
    const forma = (olho.tipo === 'focinho' ? FOCINHOS : FORMAS)[tamanho]
    const x0 = Math.floor(olho.x * largura) - Math.floor(forma[0].length / 2)
    // o focinho é achatado: a linha de cima fica onde se tocou
    const y0 = Math.floor(olho.y * altura) - Math.floor((forma.length - (olho.tipo === 'focinho' ? 1 : 0)) / 2)
    forma.forEach((linha, j) => [...linha].forEach((letra, i) => {
      const x = x0 + i, y = y0 + j
      if (letra !== '.' && x >= 0 && y >= 0 && x < largura && y < altura) saida[y * largura + x] = cor[letra]
    }))
  }
  return saida
}
