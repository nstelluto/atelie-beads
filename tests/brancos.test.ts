import { describe, expect, it } from 'vitest'
import { branquear } from '../src/lib/brancos'

const um = (c: number[]) => Array.from(branquear({ data: new Uint8ClampedArray([...c, 255]), width: 1, height: 1 }).data).slice(0, 3)

describe('brancos amarelados por reflexo', () => {
  it('pelo branco com reflexo amarelo, claro ou na sombra, fica neutro', () => {
    for (const c of [[231, 218, 196], [212, 194, 165], [186, 166, 136]]) {
      const [r, g, b] = um(c)
      expect(r - b, `${c}`).toBeLessThan((c[0] - c[2]) * 0.4)
      expect(g, `${c}`).toBeGreaterThanOrEqual(c[1])
    }
  })
  it('não mexe no que tem cor de verdade nem no escuro', () => {
    for (const c of [[232, 175, 80], [190, 140, 55], [24, 18, 12], [215, 150, 145]]) expect(um(c)).toEqual(c)
  })
  it('não altera a imagem original', () => {
    const data = new Uint8ClampedArray([231, 218, 196, 255])
    branquear({ data, width: 1, height: 1 })
    expect(Array.from(data)).toEqual([231, 218, 196, 255])
  })
})
