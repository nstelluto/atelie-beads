import { describe, expect, it } from 'vitest'
import { MISSOES, criarJogo } from '../src/jogo'

const armazem = () => {
  const m = new Map<string, string>()
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('missões', () => {
  it('cada passo conta uma vez só', () => {
    const j = criarJogo(armazem())
    expect(j.ganhar('imagem')?.missao.id).toBe('imagem')
    expect(j.ganhar('imagem')).toBeNull()
    expect(j.ver().feitas).toEqual(['imagem'])
  })
  it('não existe mais nível nem XP', () => {
    const j = criarJogo(armazem())
    j.ganhar('imagem')
    expect(j.ver()).not.toHaveProperty('xp')
    expect(MISSOES.every(m => !('xp' in m))).toBe(true)
  })
  it('ignora missão que não existe', () => {
    const j = criarJogo(armazem())
    expect(j.ganhar('xyz')).toBeNull()
    expect(j.ver().feitas).toEqual([])
  })
  it('guarda no aparelho e lê de volta', () => {
    const a = armazem()
    criarJogo(a).ganhar('baixar')
    expect(criarJogo(a).ver().feitas).toEqual(['baixar'])
  })
  it('funciona sem armazenamento ou com dado quebrado', () => {
    const quebrado = { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } }
    expect(criarJogo(quebrado).ganhar('imagem')).not.toBeNull()
    const a = armazem(); a.setItem('atelie:jogo', '{lixo')
    expect(criarJogo(a).ver().feitas).toEqual([])
  })
  it('lê dados antigos com XP e descarta passos inventados', () => {
    const a = armazem(); a.setItem('atelie:jogo', JSON.stringify({ feitas: ['imagem', 'imagem', 'xyz'], xp: 99999 }))
    expect(criarJogo(a).ver().feitas).toEqual(['imagem'])
  })
  it('avisa quem acompanha', () => {
    const j = criarJogo(armazem())
    const vistos: string[] = []
    j.aoGanhar(g => vistos.push(g.missao.id))
    let mudou = 0
    j.assinar(() => mudou++)
    j.ganhar('nome')
    expect(vistos).toEqual(['nome'])
    expect(mudou).toBe(1)
  })
})
