import { describe, expect, it } from 'vitest'
import { lerPecaDeBeads, moldeDaPeca } from '../src/lib/beads'
import { CORES, hexParaRgb, lab } from '../src/lib/cores'
import type { Pixels } from '../src/lib/imagem'

type C = [number, number, number]
const FUNDO: C = [214, 210, 204]
const CORES_PECA: Record<string, C> = { p: [28, 28, 30], v: [210, 20, 30], b: [246, 246, 246], s: [240, 205, 160] }
const DESENHO = [
  '..pppp..',
  '.ppppppp',
  '.psspppp',
  '.sssspp.',
  'vvvvvvvv',
  'bbbvvbbv',
  'bbbbbbbb',
]

/** Foto de beads: anéis com furo, numa grade de passo "quebrado", com sombra. */
function foto(passo = 17.4, ox = 23.5, oy = 31, sobra = false, furoPreto = false): Pixels {
  const width = 220, height = 180
  const data = new Uint8ClampedArray(width * height * 4)
  const por = (x: number, y: number, c: C) => data.set([...c, 255], (y * width + x) * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let cor = FUNDO
    const i = Math.floor((x - ox) / passo), j = Math.floor((y - oy) / passo)
    const letra = DESENHO[j]?.[i]
    if (letra && letra !== '.') {
      const dx = x - ox - (i + 0.5) * passo, dy = y - oy - (j + 0.5) * passo, r = Math.hypot(dx, dy)
      if (furoPreto && letra === 'p' && r < passo * 0.5) cor = CORES_PECA.p // furo que não se vê, comum no bead preto
      else if (r < passo * 0.5 && r > passo * 0.17) {
        const sombra = 1 - 0.18 * Math.max(0, dy / (passo / 2))
        cor = CORES_PECA[letra].map(v => v * sombra) as C
      }
    }
    // bolinha solta ao lado, como a legenda de cores de um site
    if (sobra && Math.hypot(x - 205, y - 20) < 8) cor = [210, 20, 30]
    por(x, y, cor)
  }
  return { data, width, height }
}
const perto = (a: C, b: C) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 40
function confere(m: NonNullable<ReturnType<typeof lerPecaDeBeads>>) {
  expect([m.largura, m.altura]).toEqual([8, 7])
  DESENHO.forEach((linha, j) => [...linha].forEach((letra, i) => {
    const c = m.cores[j * 8 + i]
    if (letra === '.') expect(c, `vazio em ${i},${j}`).toBeNull()
    else expect(c && perto(c, CORES_PECA[letra]), `bead ${letra} em ${i},${j}: ${c}`).toBe(true)
  }))
}

describe('foto de uma peça de beads', () => {
  it('lê um quadradinho por bead, com a cor do anel e não a do furo', () => confere(lerPecaDeBeads(foto())!))
  it('funciona com outro tamanho de bead na foto', () => confere(lerPecaDeBeads(foto(12.3, 40, 12))!))
  it('não toma por fundo o bead preto sem furo visível, na beirada', () => confere(lerPecaDeBeads(foto(17.4, 23.5, 31, false, true))!))
  it('ignora bolinhas soltas fora da peça', () => confere(lerPecaDeBeads(foto(17.4, 23.5, 31, true))!))
  it('não confunde uma foto comum com peça de beads', () => {
    const data = new Uint8ClampedArray(200 * 200 * 4)
    for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) {
      const r = ((x * 37 + y * 91 + x * y) % 29) - 14
      data.set([120 + x / 2 + r, 90 + y / 3 + r, 70 + r, 255], (y * 200 + x) * 4)
    }
    expect(lerPecaDeBeads({ data, width: 200, height: 200 })).toBeNull()
  })
})

describe('molde a partir da peça lida', () => {
  const todas = CORES.map((_, i) => i)
  const molde = (cores: (C | null)[]) => moldeDaPeca({ largura: cores.length, altura: 1, cores, quadro: { x: 0, y: 0, w: 1, h: 1 } }, todas, -1)
  const codigos = (cores: (C | null)[]) => molde(cores).celulas.map(v => (v < 0 ? null : CORES[v].codigo))

  it('branco e preto fotografados com sombra continuam branco e preto, e o cinza continua cinza', () => {
    const [branco, preto, cinza, vazio] = codigos([[228, 226, 224], [31, 31, 31], [178, 180, 185], null])
    expect([branco, preto, vazio]).toEqual(['H2', 'H7', null])
    expect(['H2', 'H7']).not.toContain(cinza)
  })
  it('pequenas diferenças de luz não criam várias cores', () => {
    expect(new Set(codigos([[200, 12, 16], [204, 15, 18], [196, 10, 14], [201, 13, 17]])).size).toBe(1)
  })
  it('o marrom escuro continua marrom, não vira vinho', () => {
    const [codigo] = codigos([[68, 40, 12]])
    const [, a, b] = lab(hexParaRgb(CORES.find(c => c.codigo === codigo)!.hex))
    expect((Math.atan2(b, a) * 180) / Math.PI).toBeGreaterThan(40)
  })
})
