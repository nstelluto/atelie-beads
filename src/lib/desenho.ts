import { CORES, contarCores, rotulo, textoClaro } from './cores'
import type { Molde } from './imagem'
import { cm, numero, type Bead } from './preco'

export const MARGEM = 24
type Desenhavel = Pick<Molde, 'largura' | 'altura' | 'celulas'>

export function desenharMolde(x: CanvasRenderingContext2D, m: Desenhavel, s: number, codigos: boolean, destaque: number) {
  const { largura: W, altura: H, celulas } = m
  x.fillStyle = '#fff'
  x.fillRect(0, 0, MARGEM + W * s + 2, MARGEM + H * s + 2)
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.fillStyle = '#333'
  x.font = '10px sans-serif'
  for (let i = 4; i < W; i += 5) x.fillText(String(i + 1), MARGEM + i * s + s / 2, MARGEM / 2)
  for (let j = 4; j < H; j += 5) x.fillText(String(j + 1), MARGEM / 2, MARGEM + j * s + s / 2)
  x.font = `bold ${s * 0.4}px sans-serif`
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const c = celulas[j * W + i], px = MARGEM + i * s, py = MARGEM + j * s
      if (c < 0) { x.fillStyle = '#c9cbd4'; x.fillRect(px + s / 2 - 1, py + s / 2 - 1, 2, 2); continue }
      x.globalAlpha = destaque >= 0 && c !== destaque ? 0.12 : 1
      x.fillStyle = CORES[c].hex
      x.fillRect(px, py, s, s)
      if (codigos && s >= 18) {
        x.fillStyle = textoClaro(c) ? '#fff' : '#000'
        x.fillText(CORES[c].codigo, px + s / 2, py + s / 2 + 1)
      }
      x.globalAlpha = 1
    }
  const linhas = (n: number, comprimento: number, horizontal: boolean) => {
    for (let i = 0; i <= n; i++) {
      x.fillStyle = i % 10 === 0 || i === n ? '#222' : 'rgba(90,90,110,.4)'
      const e = i % 10 === 0 ? 2 : 1, p = MARGEM + i * s
      if (horizontal) x.fillRect(MARGEM, p, comprimento * s, e)
      else x.fillRect(p, MARGEM, e, comprimento * s)
    }
  }
  linhas(W, H, false)
  linhas(H, W, true)
}

/** Folha para baixar: molde + legenda. */
export function folhaPNG(m: Desenhavel, bead: Bead): HTMLCanvasElement {
  const s = Math.max(22, Math.min(32, Math.floor(2400 / Math.max(m.largura, m.altura))))
  const lista = contarCores(m.celulas)
  const larguraGrade = MARGEM + m.largura * s + 2, alturaGrade = MARGEM + m.altura * s + 2
  const c = document.createElement('canvas')
  const colunas = Math.max(1, Math.floor(Math.max(larguraGrade, 600) / 300))
  c.width = Math.max(larguraGrade, 600) + 40
  c.height = alturaGrade + 110 + Math.ceil(lista.length / colunas) * 32
  const x = c.getContext('2d')!
  x.fillStyle = '#fff'
  x.fillRect(0, 0, c.width, c.height)
  x.fillStyle = '#111'
  x.font = 'bold 20px sans-serif'
  const total = lista.reduce((a, b) => a + b[1], 0)
  x.fillText(`Hama ${bead.replace('.', ',')} mm · ${numero(cm(m.largura, bead))} × ${numero(cm(m.altura, bead))} cm · ${total} beads`, 20, 32, c.width - 40)
  x.save()
  x.translate(20, 50)
  desenharMolde(x, m, s, true, -1)
  x.restore()
  x.textAlign = 'left'
  x.textBaseline = 'middle'
  x.font = '17px sans-serif'
  lista.forEach(([i, n], k) => {
    const px = 20 + (k % colunas) * 300, py = alturaGrade + 80 + Math.floor(k / colunas) * 32
    x.fillStyle = CORES[i].hex
    x.fillRect(px, py, 24, 24)
    x.strokeStyle = '#555'
    x.strokeRect(px, py, 24, 24)
    x.fillStyle = '#111'
    x.fillText(`${rotulo(i)}: ${n}`, px + 34, py + 13)
  })
  return c
}
