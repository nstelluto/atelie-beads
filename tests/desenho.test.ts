import { describe, expect, it } from 'vitest'
import { CORES, hexParaRgb } from '../src/lib/cores'
import { contornar, fotoParaMolde, limparSoltos, type OpcoesFoto } from '../src/lib/foto'
import { aplicarMascara } from '../src/lib/mascara'

const cor = (codigo: string) => CORES.findIndex(c => c.codigo === codigo)
const PRETO = cor('H7'), VERMELHO = cor('F25'), AMARELO = cor('A5')
const op: OpcoesFoto = { largura: 20, maxCores: 8, permitidas: CORES.map((_, i) => i), brilho: 0, contraste: 0, nitidez: 0, suavizar: false, removerFundo: false, tolerancia: 14, estilo: 'desenho', contorno: true, fundo: -1 }

describe('limpeza de beads soltos', () => {
  const V = VERMELHO
  it('troca um bead perdido pela cor em volta', () => {
    const c = [V, V, V, V, cor('F5'), V, V, V, V]
    expect(limparSoltos(c, 3)[4]).toBe(V)
  })
  it('mantém um detalhe de cor muito diferente (brilho do olho)', () => {
    const c = [PRETO, PRETO, PRETO, PRETO, cor('H2'), PRETO, PRETO, PRETO, PRETO]
    expect(limparSoltos(c, 3)[4]).toBe(cor('H2'))
  })
})

describe('contorno', () => {
  it('pinta de escuro os vazios encostados na peça', () => {
    const c = [-1, -1, -1, -1, AMARELO, -1, -1, -1, -1]
    expect(contornar(c, 3, PRETO)).toEqual([-1, PRETO, -1, PRETO, AMARELO, PRETO, -1, PRETO, -1])
  })
})

describe('máscara da IA', () => {
  const pixels = { data: new Uint8ClampedArray(4 * 2 * 4).fill(255), width: 4, height: 2 }
  it('apaga o que a máscara diz que é fundo, em qualquer resolução', () => {
    const r = aplicarMascara(pixels, new Float32Array([1, 0]), 2, 1)
    expect([0, 1, 2, 3].map(x => r.data[x * 4 + 3])).toEqual([255, 255, 0, 0])
    expect(pixels.data[11]).toBe(255) // não altera o original
  })
})

describe('estilo desenho', () => {
  // quadrado amarelo no meio de uma imagem transparente
  const data = new Uint8ClampedArray(100 * 100 * 4)
  for (let y = 30; y < 70; y++) for (let x = 20; x < 80; x++) data.set([...hexParaRgb(CORES[AMARELO].hex), 255], (y * 100 + x) * 4)
  const img = { data, width: 100, height: 100 }

  it('ganha contorno e margem, sem passar da largura pedida', () => {
    const m = fotoParaMolde(img, op)
    expect(m.largura).toBe(20)
    expect(m.celulas[0]).toBe(-1) // canto fora do contorno
    expect(m.celulas[1]).toBe(PRETO)
    expect(m.celulas[m.largura + 1]).toBe(AMARELO)
  })
  it('pode preencher o fundo com uma cor', () => {
    const m = fotoParaMolde(img, { ...op, fundo: VERMELHO })
    expect(m.celulas[0]).toBe(VERMELHO)
    expect(m.celulas.includes(-1)).toBe(false)
  })
  it('diz que pedaço da foto o molde cobre, para o antes e depois alinhar', () => {
    const m = fotoParaMolde(img, op)
    // 18 beads cobrem os 60 px da peça; há 1 bead de margem de cada lado
    expect(m.quadro.x).toBeCloseTo(20 - 60 / 18)
    expect(m.quadro.w).toBeCloseTo(60 + 2 * (60 / 18))
  })
})

describe('tamanho automático', () => {
  it('foto em pé: o lado maior fica com 58 beads, não a largura', () => {
    const data = new Uint8ClampedArray(100 * 300 * 4).fill(200)
    const m = fotoParaMolde({ data, width: 100, height: 300 }, { ...op, largura: 0, contorno: false })
    expect([m.largura, m.altura]).toEqual([19, 58])
  })
})

describe('tamanho automático com contorno', () => {
  it('já contando o contorno, cabe em 2 placas', () => {
    const data = new Uint8ClampedArray(100 * 300 * 4).fill(200)
    expect(fotoParaMolde({ data, width: 100, height: 300 }, { ...op, largura: 0 }).altura).toBe(58)
  })
})
