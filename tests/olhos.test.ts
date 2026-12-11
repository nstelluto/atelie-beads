import { describe, expect, it } from 'vitest'
import { colocarOlhos } from '../src/lib/olhos'

const cores = { iris: 1, preto: 2, branco: 3 }
const base = Array<number>(12 * 8).fill(0)
const em = (c: number[], x: number, y: number) => c[y * 12 + x]

describe('olhos desenhados', () => {
  it('desenha contorno, íris, pupila e brilho no lugar tocado, sem mexer no resto', () => {
    const c = colocarOlhos(base, 12, [{ x: 0.5, y: 0.5 }], 'medio', cores)
    expect(c).not.toBe(base)
    expect(em(c, 6, 4)).toBe(cores.preto) // pupila no centro
    expect([cores.iris, cores.branco, cores.preto].every(v => c.includes(v))).toBe(true)
    expect(c.filter(v => v === cores.branco).length).toBe(1)
    expect(em(c, 0, 0)).toBe(0)
  })
  it('o olho grande ocupa mais beads que o pequeno', () => {
    const mudou = (t: 'pequeno' | 'grande') => colocarOlhos(base, 12, [{ x: 0.5, y: 0.5 }], t, cores).filter(v => v !== 0).length
    expect(mudou('grande')).toBeGreaterThan(mudou('pequeno'))
  })
  it('na beirada, corta o que ficaria de fora em vez de aparecer do outro lado', () => {
    const c = colocarOlhos(base, 12, [{ x: 0.99, y: 0.5 }], 'grande', cores)
    expect(c).toHaveLength(base.length)
    for (let y = 0; y < 8; y++) expect(em(c, 0, y)).toBe(0)
  })
})

describe('focinho', () => {
  it('desenha um triângulo rosa no lugar tocado, junto com os olhos', () => {
    const c = colocarOlhos(base, 12, [{ x: 0.5, y: 0.5, tipo: 'focinho' }], 'pequeno', { ...cores, rosa: 4 })
    expect([em(c, 5, 4), em(c, 6, 4), em(c, 7, 4), em(c, 6, 5)]).toEqual([4, 4, 4, 4])
    expect(c.filter(v => v !== 0).length).toBe(4)
  })
})
