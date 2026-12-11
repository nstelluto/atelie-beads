import { describe, expect, it } from 'vitest'
import { CORES, hexParaRgb } from '../src/lib/cores'
import { fotoParaMolde, type OpcoesFoto } from '../src/lib/foto'
import type { Pixels } from '../src/lib/imagem'
import { CARTEIRA_NOVA, gastar } from '../src/lib/pontos'

const op: OpcoesFoto = { largura: 20, maxCores: 8, permitidas: CORES.map((_, i) => i), brilho: 0, contraste: 0, nitidez: 0, suavizar: false, removerFundo: false, tolerancia: 14, estilo: 'fiel', contorno: false, fundo: -1 }

function imagem(w: number, h: number, cor: (x: number, y: number) => string): Pixels {
  const data = new Uint8ClampedArray(w * h * 4).fill(255)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(hexParaRgb(cor(x, y)), (y * w + x) * 4)
  return { data, width: w, height: h }
}

describe('foto em molde', () => {
  it('mantém a proporção da imagem', () => {
    const m = fotoParaMolde(imagem(200, 100, () => '#808080'), op)
    expect([m.largura, m.altura, m.celulas.length]).toEqual([20, 10, 200])
  })
  it('respeita o máximo de cores', () => {
    const degrade = imagem(256, 64, (x, y) => '#' + [x, y * 4, 255 - x].map(v => v.toString(16).padStart(2, '0')).join(''))
    expect(new Set(fotoParaMolde(degrade, { ...op, maxCores: 6 }).celulas).size).toBeLessThanOrEqual(6)
  })
  it('não perde um detalhe pequeno e diferente, como o olho', () => {
    // pelo em muitos tons de caramelo, com um único bead azul
    const pelo = ['#b8742f', '#c07c36', '#a96a29', '#d08c44', '#9a5f22', '#c98a4b']
    const m = fotoParaMolde(imagem(200, 200, (x, y) => (x >= 100 && x < 110 && y >= 100 && y < 110 ? '#1c5bb5' : pelo[(Math.floor(x / 10) * 7 + Math.floor(y / 10) * 3) % 6])), { ...op, maxCores: 3 })
    expect(CORES[m.celulas[10 * 20 + 10]].nome).toMatch(/Azul/)
  })
  it('só usa as cores permitidas', () => {
    const m = fotoParaMolde(imagem(40, 40, () => '#ff0000'), { ...op, permitidas: [0, 1] })
    expect(m.celulas.every(v => v === 0 || v === 1)).toBe(true)
  })
  it('suavizar mistura duas cores para imitar um tom do meio', () => {
    const preto = CORES.findIndex(c => c.codigo === 'H7'), branco = CORES.findIndex(c => c.codigo === 'H2')
    const cinza = imagem(100, 100, () => '#808080')
    const duro = fotoParaMolde(cinza, { ...op, permitidas: [preto, branco] })
    const suave = fotoParaMolde(cinza, { ...op, permitidas: [preto, branco], suavizar: true })
    expect(new Set(duro.celulas).size).toBe(1)
    expect(new Set(suave.celulas).size).toBe(2)
  })
})

describe('pontos', () => {
  it('começa com 4', () => expect(CARTEIRA_NOVA.saldo).toBe(4))
  it('uma foto nova gasta 1 ponto, a mesma foto não gasta de novo', () => {
    const um = gastar(CARTEIRA_NOVA, 'cachorro')
    expect(um.saldo).toBe(3)
    expect(gastar(um, 'cachorro')).toBe(um)
  })
  it('sem saldo, não libera foto nova', () =>
    expect(() => gastar({ saldo: 0, fotos: [] }, 'gato')).toThrow(/pontos/))
})
