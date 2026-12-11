import { describe, expect, it } from 'vitest'
import { darBaixa } from '../src/lib/estoque'
import { desfazer, registrar, type Edicao } from '../src/lib/historico'
import { acharMontagem, guardarMontagem, marcarCor, progresso } from '../src/lib/montagem'
import { gerarPDF } from '../src/lib/pdf'
import { dividirPlacas } from '../src/lib/placas'

const cheio = (l: number, a: number, cor = 0) => Array<number>(l * a).fill(cor)

describe('placas', () => {
  it('divide 40 × 30 em beads de 5 mm em 4 placas de até 29', () => {
    const p = dividirPlacas(40, 30, cheio(40, 30), '5')
    expect(p.map(x => [x.largura, x.altura])).toEqual([[29, 29], [11, 29], [29, 1], [11, 1]])
    expect(p.reduce((s, x) => s + x.total, 0)).toBe(1200)
  })
  it('guarda a posição de cada quadradinho no molde inteiro', () =>
    expect(dividirPlacas(30, 1, cheio(30, 1), '5')[1].indices).toEqual([29]))
  it('pula placa sem nenhum bead', () => {
    const c = cheio(58, 1, -1); c[40] = 3
    const p = dividirPlacas(58, 1, c, '5')
    expect(p).toHaveLength(1)
    expect([p[0].linha, p[0].coluna]).toEqual([1, 2])
  })
})

describe('desfazer', () => {
  const inicio: Edicao = { celulas: [0, 0], passado: [] }
  it('volta um passo', () => expect(desfazer(registrar(inicio, [1, 0])).celulas).toEqual([0, 0]))
  it('um traço contínuo é um passo só', () => {
    const e = registrar(registrar(inicio, [1, 0]), [1, 1], true)
    expect(desfazer(e).celulas).toEqual([0, 0])
  })
  it('sem histórico não muda nada', () => expect(desfazer(inicio)).toBe(inicio))
})

describe('montagem', () => {
  const celulas = [0, 0, 1, 1, -1, 1, 0, 0, 1, 1]
  it('marca só a cor pedida dentro da placa', () =>
    expect([...marcarCor(new Set(), celulas, [0, 1, 2, 3], 1)]).toEqual([2, 3]))
  it('conta o progresso sem os vazios', () => expect(progresso(celulas, new Set([0, 1]))).toEqual({ feitos: 2, total: 9 }))
  it('recupera o progresso depois de corrigir um bead', () => {
    const lista = guardarMontagem([], 10, 1, celulas, new Set([0, 2]))
    const corrigido = [...celulas]; corrigido[2] = 5
    expect([...acharMontagem(lista, 10, 1, corrigido)]).toEqual([0])
  })
  it('não mistura peças diferentes do mesmo tamanho', () => {
    const lista = guardarMontagem([], 10, 1, celulas, new Set([0]))
    expect(acharMontagem(lista, 10, 1, cheio(10, 1, 7)).size).toBe(0)
  })
})

describe('baixa no estoque', () => {
  const itens = [{ id: 'a', codigo: 'A1', bead: '5' as const, quantidade: 10 }, { id: 'b', codigo: 'A1', bead: '2.6' as const, quantidade: 10 }]
  it('desconta do bead certo, vezes o número de peças', () =>
    expect(darBaixa(itens, [0, 0, 0, -1], '5', 2).atualizados).toEqual([{ ...itens[0], quantidade: 4 }]))
  it('não fica negativo e avisa o que faltou', () => {
    const r = darBaixa(itens, cheio(12, 1, 0), '5', 1)
    expect(r.atualizados[0].quantidade).toBe(0)
    expect(r.faltas).toEqual([{ codigo: 'A1', quantidade: 2 }])
  })
})

describe('PDF em tamanho real', () => {
  const texto = (b: Uint8Array) => Array.from(b, x => String.fromCharCode(x)).join('')
  it('uma página por placa, em A4', () => {
    const t = texto(gerarPDF({ largura: 40, altura: 10, celulas: cheio(40, 10) }, '5', 5))
    expect(t.startsWith('%PDF-1.4')).toBe(true)
    expect(t.match(/\/Type \/Page\b/g)).toHaveLength(2)
    expect(t).toContain('/MediaBox [0 0 595.28 841.89]')
  })
  it('cada quadradinho mede exatamente o passo em mm', () =>
    expect(texto(gerarPDF({ largura: 1, altura: 1, celulas: [0] }, '5', 5))).toContain(' 14.173 14.173 re f'))
  it('o índice do arquivo aponta para os objetos certos', () => {
    const t = texto(gerarPDF({ largura: 3, altura: 3, celulas: cheio(3, 3) }, '2.6', 2.6))
    const inicio = Number(t.match(/startxref\n(\d+)/)![1])
    expect(t.slice(inicio, inicio + 4)).toBe('xref')
    const posicoes = [...t.slice(inicio).matchAll(/(\d{10}) 00000 n/g)].map(m => Number(m[1]))
    posicoes.forEach((p, i) => expect(t.slice(p).startsWith(`${i + 1} 0 obj`)).toBe(true))
  })
})
