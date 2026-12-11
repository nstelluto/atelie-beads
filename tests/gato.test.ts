import { describe, expect, it } from 'vitest'
import { detalhesDoGato, detectarRosto, type Cascata } from '../src/lib/gato'
import type { Pixels } from '../src/lib/imagem'

type C = [number, number, number]
function imagem(w: number, h: number, cor: (x: number, y: number) => C): Pixels {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...cor(x, y), 255], (y * w + x) * 4)
  return { data, width: w, height: h }
}
// detector de mentira: aceita janela com o meio escuro entre lados claros
const cascata: Cascata = { janela: 24, atributos: [[0, 0, 24, 24, -1, 8, 0, 8, 24, 3]], estagios: [[0.5, [0, -0.2, 1, 0]]] }

describe('detector de rosto', () => {
  it('acha o padrão onde ele está', () => {
    const r = detectarRosto(imagem(200, 160, (x, y) => (x >= 90 && x < 120 && y >= 40 && y < 130 ? [20, 20, 20] : [230, 230, 230])), cascata)!
    expect(Math.abs(r.x + r.w / 2 - 105)).toBeLessThan(12)
  })
  it('imagem lisa não tem rosto', () => expect(detectarRosto(imagem(200, 160, () => [128, 128, 128]), cascata)).toBeNull())
})

describe('olhos e focinho dentro do rosto', () => {
  // rosto de 200 px: olhos oliva com pupila um pouco fora do lugar esperado, nariz rosa
  const gato = imagem(300, 300, (x, y) => {
    for (const [ox, oy] of [[116, 128], [184, 128]]) {
      const d = Math.hypot(x - ox, y - oy)
      if (d < 5) return [10, 8, 4]
      if (d < 14) return [130, 125, 50]
    }
    if (Math.hypot(x - 150, y - 188) < 9) return [215, 150, 145]
    return y > 160 && x > 100 && x < 200 ? [230, 225, 215] : [22, 18, 14]
  })
  const rosto = { x: 50, y: 50, w: 200, h: 200 }

  it('acha os dois olhos perto de onde estão', () => {
    const { olhos } = detalhesDoGato(gato, rosto)
    expect(olhos).toHaveLength(2)
    expect(Math.hypot(olhos[0].x - 116, olhos[0].y - 128)).toBeLessThan(8)
    expect(Math.hypot(olhos[1].x - 184, olhos[1].y - 128)).toBeLessThan(8)
  })
  it('acha olhos bem afastados, perto das laterais do rosto', () => {
    // rosto largo ou de três quartos: olhos a 16% e 84% da largura, não a 31% e 69%
    const largo = imagem(300, 300, (x, y) => {
      for (const [ox, oy] of [[82, 128], [218, 128]]) {
        const d = Math.hypot(x - ox, y - oy)
        if (d < 5) return [10, 8, 4]
        if (d < 14) return [130, 125, 50]
      }
      return y > 160 && x > 100 && x < 200 ? [230, 225, 215] : [22, 18, 14]
    })
    const { olhos } = detalhesDoGato(largo, rosto)
    expect(Math.hypot(olhos[0].x - 82, olhos[0].y - 128)).toBeLessThan(8)
    expect(Math.hypot(olhos[1].x - 218, olhos[1].y - 128)).toBeLessThan(8)
  })
  it('não confunde a beira da mancha branca com o olho', () => {
    // íris de um verde apagado, colada numa faixa branca entre os olhos, como num gato preto e branco
    const preto = imagem(300, 300, (x, y) => {
      for (const [ox, oy] of [[104, 136], [196, 134]]) {
        const d = Math.hypot(x - ox, y - oy)
        if (d < 4) return [12, 12, 10]
        if (d < 9) return [104, 100, 82]
      }
      if (x > 134 && x < 168 && y > 60) return [238, 232, 226]
      return y > 190 ? [236, 230, 224] : [28, 26, 24]
    })
    const { olhos } = detalhesDoGato(preto, rosto)
    expect(Math.hypot(olhos[0].x - 104, olhos[0].y - 136)).toBeLessThan(6)
    expect(Math.hypot(olhos[1].x - 196, olhos[1].y - 134)).toBeLessThan(6)
  })
  it('reconhece a cor dos olhos e o nariz rosa', () => {
    const d = detalhesDoGato(gato, rosto)
    expect(['Verde', 'Amarelo']).toContain(d.iris)
    expect(Math.hypot(d.focinho!.x - 150, d.focinho!.y - 188)).toBeLessThan(10)
  })
  it('sem nariz rosa, não inventa um focinho', () => {
    expect(detalhesDoGato(imagem(300, 300, () => [60, 55, 50]), rosto).focinho).toBeNull()
  })
})
