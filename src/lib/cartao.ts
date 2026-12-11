import { CORES } from './cores'
import type { Molde } from './imagem'

export interface DadosCartao { nome: string; tamanho: string; preco: string; contato: string; foto: HTMLImageElement | null }

/** Cartão 1080 × 1350 (formato de post) para mandar à cliente. */
export function desenharCartao(c: HTMLCanvasElement, m: Pick<Molde, 'largura' | 'altura' | 'celulas'>, d: DadosCartao) {
  c.width = 1080
  c.height = 1350
  const x = c.getContext('2d')!
  x.fillStyle = '#f3f1ff'
  x.fillRect(0, 0, 1080, 1350)
  x.fillStyle = '#fff'
  x.beginPath()
  x.roundRect(60, 60, 960, 860, 48)
  x.fill()
  if (d.foto) {
    const k = Math.min(880 / d.foto.width, 780 / d.foto.height)
    x.drawImage(d.foto, 540 - (d.foto.width * k) / 2, 490 - (d.foto.height * k) / 2, d.foto.width * k, d.foto.height * k)
  } else {
    const s = Math.min(820 / m.largura, 740 / m.altura)
    const x0 = 540 - (m.largura * s) / 2, y0 = 490 - (m.altura * s) / 2
    m.celulas.forEach((v, i) => {
      if (v < 0) return
      x.strokeStyle = CORES[v].hex
      x.lineWidth = s * 0.34
      x.beginPath()
      x.arc(x0 + (i % m.largura) * s + s / 2, y0 + Math.floor(i / m.largura) * s + s / 2, s * 0.3, 0, 7)
      x.stroke()
    })
  }
  x.textAlign = 'center'
  x.fillStyle = '#201a47'
  x.font = '600 68px Fredoka, system-ui, sans-serif'
  x.fillText(d.nome, 540, 1030, 960)
  x.fillStyle = '#6b668f'
  x.font = '36px "Nunito Sans", system-ui, sans-serif'
  x.fillText(d.tamanho, 540, 1095, 960)
  x.fillStyle = '#5b47e0'
  x.font = '600 90px Fredoka, system-ui, sans-serif'
  x.fillText(d.preco, 540, 1210, 960)
  x.fillStyle = '#201a47'
  x.font = '34px "Nunito Sans", system-ui, sans-serif'
  x.fillText(d.contato, 540, 1290, 960)
}
