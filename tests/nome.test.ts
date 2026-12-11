import { describe, expect, it } from 'vitest'
import { CORES } from '../src/lib/cores'
import { moldeDoNome } from '../src/lib/nome'

const codigo = (c: string) => CORES.findIndex(x => x.codigo === c)
const op = { cores: [codigo('F8'), codigo('C8')], contorno: codigo('H7'), escala: 1 }
const desenho = (texto: string, escala = 1) => {
  const m = moldeDoNome(texto, { ...op, escala })!
  return Array.from({ length: m.altura }, (_, y) =>
    Array.from({ length: m.largura }, (_, x) => { const v = m.celulas[y * m.largura + x]; return v < 0 ? '.' : v === op.contorno ? '#' : String(op.cores.indexOf(v)) }).join(''))
}

describe('nome em beads', () => {
  it('desenha a letra com contorno em volta, inclusive nos cantos', () => {
    expect(desenho('I')).toEqual([
      '#####',
      '#000#',
      '##0##',
      '.#0#.',
      '.#0#.',
      '.#0#.',
      '##0##',
      '#000#',
      '#####',
    ])
  })
  it('alterna as cores letra por letra', () => {
    const linhas = desenho('III')
    expect(linhas[1]).toBe('#000#111#000#')
  })
  it('dobra a espessura no tamanho grande', () => {
    const m = moldeDoNome('I', { ...op, escala: 2 })!
    expect([m.largura, m.altura]).toEqual([8, 16])
  })
  it('aceita acentos, cedilha e minúsculas', () => {
    const joao = desenho('João'), semAcento = desenho('JOAO')
    expect(joao.length).toBeGreaterThan(semAcento.length) // o til ocupa linhas acima
    expect(desenho('Ç').length).toBeGreaterThan(desenho('C').length)
  })
  it('deixa um espaço entre palavras e ignora o que não sabe desenhar', () => {
    expect(moldeDoNome('I I', op)!.largura).toBeGreaterThan(moldeDoNome('II', op)!.largura)
    expect(desenho('I😀')).toEqual(desenho('I'))
    expect(moldeDoNome('  ', op)).toBeNull()
  })
})
