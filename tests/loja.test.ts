import { describe, expect, it } from 'vitest'
import { mensagemEncomenda } from '../src/lib/encomenda'
import { EXEMPLOS, MAPAS } from '../src/lib/exemplo'

describe('mensagem de encomenda', () => {
  const m = mensagemEncomenda({ nome: 'Coração', largura: 29, altura: 29, bead: '5', total: 640, cores: 7, preco: 40 })
  it('traz nome, tamanho em cm, beads e cores', () => {
    expect(m).toContain('Coração')
    expect(m).toContain('14,5 × 14,5 cm')
    expect(m).toContain('640 beads')
    expect(m).toContain('7 cores')
  })
  it('diz que a imagem vai junto', () => expect(m).toMatch(/imagem/i))
  it('sem nome usa um nome padrão', () =>
    expect(mensagemEncomenda({ nome: ' ', largura: 10, altura: 10, bead: '2.6', total: 50, cores: 2, preco: 5 })).toContain('Peça de beads'))
})

describe('exemplos prontos', () => {
  it('tem pelo menos 4', () => expect(EXEMPLOS.length).toBeGreaterThanOrEqual(4))
  it.each(Object.entries(MAPAS))('%s: linhas do mesmo tamanho e só cores conhecidas', (_, mapa) => {
    const largura = mapa.linhas[0].length
    expect(mapa.linhas.every(l => l.length === largura)).toBe(true)
    for (const l of mapa.linhas) for (const c of l) if (c !== '.') expect(mapa.cores[c]).toBeDefined()
  })
})
