import { describe, expect, it } from 'vitest'
import { MISSOES, criarJogo, nivelDe, progressoNivel } from '../src/jogo'

const armazem = () => {
  const m = new Map<string, string>()
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('níveis', () => {
  it('sobe a cada 100 de XP', () => {
    expect([0, 99, 100, 250].map(nivelDe)).toEqual([1, 1, 2, 3])
  })
  it('mostra quanto falta para o próximo nível', () => {
    expect(progressoNivel(130)).toMatchObject({ nivel: 2, noNivel: 30, falta: 70, pct: 30 })
  })
  it('cumprir todas as missões leva ao nível 3', () => {
    expect(nivelDe(MISSOES.reduce((s, m) => s + m.xp, 0))).toBe(3)
  })
})

describe('missões', () => {
  it('dá o XP da missão uma vez só', () => {
    const j = criarJogo(armazem())
    expect(j.ganhar('imagem')).toMatchObject({ xp: 10, subiu: false })
    expect(j.ganhar('imagem')).toBeNull()
    expect(j.ver()).toMatchObject({ xp: 10, feitas: ['imagem'] })
  })
  it('avisa quando passa de nível', () => {
    const j = criarJogo(armazem())
    for (const id of ['imagem', 'tamanho', 'baixar', 'montar', 'nome']) expect(j.ganhar(id)).toMatchObject({ subiu: false }) // 70 XP
    expect(j.ganhar('foto')).toMatchObject({ subiu: true, nivel: 2 }) // 100 XP
  })
  it('ignora missão que não existe', () => {
    const j = criarJogo(armazem())
    expect(j.ganhar('xyz')).toBeNull()
    expect(j.ver().xp).toBe(0)
  })
  it('guarda no aparelho e lê de volta', () => {
    const a = armazem()
    criarJogo(a).ganhar('baixar')
    expect(criarJogo(a).ver()).toMatchObject({ xp: 20, feitas: ['baixar'] })
  })
  it('funciona sem armazenamento ou com dado quebrado', () => {
    const quebrado = { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } }
    const j = criarJogo(quebrado)
    expect(j.ganhar('imagem')).not.toBeNull()
    const a = armazem(); a.setItem('atelie:jogo', '{lixo')
    expect(criarJogo(a).ver()).toMatchObject({ xp: 0, feitas: [] })
  })
  it('descarta missões antigas ou inventadas ao ler, e não deixa o XP negativo ou enorme', () => {
    const a = armazem(); a.setItem('atelie:jogo', JSON.stringify({ feitas: ['imagem', 'imagem', 'xyz'], xp: 99999 }))
    expect(criarJogo(a).ver()).toMatchObject({ feitas: ['imagem'], xp: 10 })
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
