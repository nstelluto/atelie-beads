import { describe, expect, it } from 'vitest'
import { CORES, hexParaRgb, limitarCores, maisProxima } from '../src/lib/cores'
import { gerarMolde, type Opcoes, type Pixels } from '../src/lib/imagem'
import { CUSTOS_PADRAO, calcularPreco, cm, comSobra } from '../src/lib/preco'
import { FILTRO_VAZIO, combina, lerEtiquetas, normalizar } from '../src/lib/busca'

const todas = CORES.map((_, i) => i)
const opcoes: Opcoes = { removerFundo: true, tolerancia: 14, maxCores: 30, modo: 'desenho', permitidas: todas }

/** pixel art 14 × 8 com margem branca e um único quadradinho azul */
function pixelArt(): Pixels {
  const s = 30, m = 30, width = 14 * s + 2 * m, height = 8 * s + 2 * m
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  const cores = ['#c4202f', '#17171a', '#f7d117']
  for (let y = 0; y < 8 * s; y++)
    for (let x = 0; x < 14 * s; x++) {
      const i = Math.floor(x / s), j = Math.floor(y / s)
      const rgb = hexParaRgb(i === 6 && j === 3 ? '#2f6fd0' : cores[(i + j * 2) % 3])
      data.set(rgb, ((y + m) * width + x + m) * 4)
    }
  return { data, width, height }
}

describe('cores', () => {
  it('tem os 221 códigos', () => expect(CORES).toHaveLength(221))
  it('uma cor da tabela encontra ela mesma', () =>
    expect(CORES.filter(c => CORES[maisProxima(hexParaRgb(c.hex), todas)].hex !== c.hex)).toEqual([]))
  it('respeita o máximo de cores', () => expect(new Set(limitarCores([0, 1, 2, 3, 4, 5], 3)).size).toBe(3))
})

describe('molde', () => {
  it('conta os quadradinhos: 14 × 8 = 7 × 4 cm no bead de 5 mm', () => {
    const m = gerarMolde(pixelArt(), { tipo: 'auto' }, opcoes)
    expect([m.largura, m.altura, m.contado]).toEqual([14, 8, true])
    expect([cm(m.largura, '5'), cm(m.altura, '5')]).toEqual([7, 4])
  })
  it('não perde o único quadradinho azul', () => {
    const m = gerarMolde(pixelArt(), { tipo: 'auto' }, opcoes)
    expect(CORES[m.celulas[3 * 14 + 6]].nome).toMatch(/Azul/)
  })
  it('aceita altura definida à mão', () => {
    const m = gerarMolde(pixelArt(), { tipo: 'altura', valor: 14 }, opcoes)
    expect(m.altura).toBe(14)
  })
})

describe('preço', () => {
  it('soma material, trabalho, lucro', () => {
    const r = calcularPreco(200, CUSTOS_PADRAO['5'])
    expect(r.custo).toBeCloseTo(3.3 + 4 + 1.5 + 1)
    expect(r.preco).toBeCloseTo(r.custo * 1.5)
  })
  it('sobra de 10% sem erro de arredondamento', () => expect(comSobra(100, 1, 10)).toBe(110))
})

describe('busca', () => {
  const peca = { busca: normalizar('Coração fofo chaveiro'), bead: '5', cores: ['F25'], maior_cm: 8 }
  it('ignora acentos e maiúsculas', () => expect(combina(peca, { ...FILTRO_VAZIO, texto: 'CORACAO' })).toBe(true))
  it('filtra por cor e tamanho', () => {
    expect(combina(peca, { ...FILTRO_VAZIO, cor: 'F25', maxCm: 10 })).toBe(true)
    expect(combina(peca, { ...FILTRO_VAZIO, maxCm: 5 })).toBe(false)
  })
  it('limpa as etiquetas', () => expect(lerEtiquetas(' fruta, ,fruta, chaveiro ')).toEqual(['fruta', 'chaveiro']))
})
