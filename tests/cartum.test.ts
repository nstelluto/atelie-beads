import { describe, expect, it } from 'vitest'
import { desenharCartum } from '../src/lib/cartum'
import { fotoParaMolde } from '../src/lib/foto'
import { CORES, hexParaRgb, lab } from '../src/lib/cores'
import type { Pixels } from '../src/lib/imagem'

const todas = CORES.map((_, i) => i)
const caixa = { x: 0, y: 0, w: 200, h: 200 }
function imagem(cor: (x: number, y: number) => [number, number, number] | null): Pixels {
  const data = new Uint8ClampedArray(200 * 200 * 4)
  for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) { const c = cor(x, y); if (c) data.set([...c, 255], (y * 200 + x) * 4) }
  return { data, width: 200, height: 200 }
}
const pele: [number, number, number] = [232, 190, 160]
const claro = (v: number) => lab(hexParaRgb(CORES[v].hex))[0]

describe('desenho em cores chapadas', () => {
  it('uma área com textura vira uma cor só', () => {
    const m = desenharCartum(imagem((x, y) => { const r = ((x * 37 + y * 91) % 23) - 11; return [180 + r, 110 + r, 60 + r] }), caixa, 20, 20, todas, 8)
    expect(new Set(m.celulas).size).toBe(1)
  })
  it('não perde um olho menor que um quadradinho', () => {
    // cada quadradinho tem 10 px; o olho tem 6 × 6
    const m = desenharCartum(imagem((x, y) => (x >= 72 && x < 78 && y >= 72 && y < 78 ? [25, 15, 10] : pele)), caixa, 20, 20, todas, 8)
    expect(claro(m.celulas[7 * 20 + 7])).toBeLessThan(35)
    expect(claro(m.celulas[3 * 20 + 3])).toBeGreaterThan(60)
  })
  it('mantém um traço fino, como a boca', () => {
    const m = desenharCartum(imagem((x, y) => (y >= 124 && y < 128 && x >= 60 && x < 140 ? [90, 25, 30] : pele)), caixa, 20, 20, todas, 8)
    for (let i = 7; i < 13; i++) expect(claro(m.celulas[12 * 20 + i])).toBeLessThan(45)
  })
  it('o que é transparente fica vazio', () => {
    const m = desenharCartum(imagem(x => (x < 100 ? pele : null)), caixa, 20, 20, todas, 8)
    expect(m.celulas[15]).toBe(-1)
    expect(m.celulas[5]).toBeGreaterThanOrEqual(0)
  })
  it('mantém lábios, que são pouco mais escuros que a pele mas bem mais rosados', () => {
    const m = desenharCartum(imagem((x, y) => (y >= 123 && y < 128 && x >= 60 && x < 140 ? [212, 140, 140] : pele)), caixa, 20, 20, todas, 8)
    for (let i = 7; i < 13; i++) expect(m.celulas[12 * 20 + i]).not.toBe(m.celulas[3 * 20 + 3])
  })
  it('cabelo castanho não vira verde', () => {
    for (const cor of [[140, 118, 72], [62, 50, 30], [110, 92, 55]] as [number, number, number][]) {
      const m = desenharCartum(imagem(() => cor), caixa, 20, 20, todas, 8)
      expect(lab(hexParaRgb(CORES[m.celulas[0]].hex))[1]).toBeGreaterThan(-3)
    }
  })
  it('mostra os dentes, claros e sem cor, num rosto', () => {
    const m = desenharCartum(imagem((x, y) => (y >= 122 && y < 128 && x >= 70 && x < 130 ? [212, 206, 198] : [190, 140, 115])), caixa, 20, 20, todas, 8)
    for (let i = 8; i < 12; i++) expect(claro(m.celulas[12 * 20 + i])).toBeGreaterThan(claro(m.celulas[3 * 20 + 3]) + 10)
  })
  it('o olho castanho fica escuro, não um tom médio', () => {
    // íris escura no meio, borda mais clara em volta, como numa foto
    const m = desenharCartum(imagem((x, y) => { const d = Math.hypot(x - 75, y - 75); return d < 3 ? [40, 22, 15] : d < 6 ? [120, 80, 60] : pele }), caixa, 20, 20, todas, 8)
    expect(claro(m.celulas[7 * 20 + 7])).toBeLessThan(25)
  })
})

describe('cabelo escuro e colorido', () => {
  const croma = (v: number) => { const [, a, b] = lab(hexParaRgb(CORES[v].hex)); return Math.hypot(a, b) }
  it('azul bem escuro continua azul, não vira preto', () => {
    for (const cor of [[2, 18, 27], [4, 22, 32], [7, 27, 37], [10, 34, 52]] as [number, number, number][]) {
      const m = fotoParaMolde(imagem(() => cor), { largura: 20, maxCores: 18, permitidas: todas, brilho: 0, contraste: 8, nitidez: 0, suavizar: false, removerFundo: false, tolerancia: 14, estilo: 'desenho', contorno: false, fundo: -1 })
      expect(croma(m.celulas[5 * 20 + 5]), `cor ${cor}`).toBeGreaterThan(8)
    }
  })
  it('preto de verdade continua preto', () => {
    const m = desenharCartum(imagem(() => [8, 8, 10]), caixa, 20, 20, todas, 8)
    expect(claro(m.celulas[0])).toBeLessThan(12)
  })
})

describe('imagem sem fundo para tirar', () => {
  it('não ganha moldura preta nem borda vazia quando nada é transparente', () => {
    const m = fotoParaMolde(imagem(() => pele), { largura: 20, maxCores: 8, permitidas: todas, brilho: 0, contraste: 8, nitidez: 0, suavizar: false, removerFundo: false, tolerancia: 14, estilo: 'desenho', contorno: true, fundo: -1 })
    expect(m.largura).toBe(20)
    expect(new Set(m.celulas).size).toBe(1)
    expect(m.celulas[0]).toBeGreaterThanOrEqual(0)
  })
})

describe('olhos coloridos no pelo preto', () => {
  // gato preto e branco: pelo escuro, faixa branca ao lado e um olho oliva com pupila
  const gato = imagem((x, y) => {
    const d = Math.hypot((x - 70) / 1.3, y - 75)
    if (d < 4) return [15, 12, 6]
    if (d < 11) return [112, 104, 48]
    if (x > 95 && x < 125) return [232, 224, 214]
    return [24, 18, 12]
  })
  const olho = (m: number[]) => [6, 7, 8].flatMap(j => [5, 6, 7, 8].map(i => lab(hexParaRgb(CORES[m[j * 20 + i]].hex))))

  it('a íris aparece amarelada e a pupila continua escura', () => {
    const celulas = olho(desenharCartum(gato, caixa, 20, 20, todas, 18).celulas)
    expect(celulas.filter(([L, , b]) => L > 30 && b > 18).length).toBeGreaterThanOrEqual(3)
    expect(celulas.some(([L]) => L < 20)).toBe(true)
  })
  it('a cor do olho não se perde quando há poucas cores', () => {
    const celulas = olho(desenharCartum(gato, caixa, 20, 20, todas, 4).celulas)
    expect(celulas.filter(([L, , b]) => L > 30 && b > 18).length).toBeGreaterThanOrEqual(3)
  })
})
