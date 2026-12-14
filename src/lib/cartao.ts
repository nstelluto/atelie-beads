import { CORES } from './cores'
import type { Molde } from './imagem'

const FONTE_PX = '"Pixelify Sans", "Space Mono", ui-monospace, monospace'
const FONTE_TEXTO = '"Space Mono", ui-monospace, monospace'

export interface DadosCartao { nome: string; tamanho: string; preco: string; contato: string; foto: HTMLImageElement | null }

/** Cartão 1080 × 1350 (formato de post) para mandar à cliente. */
export function desenharCartao(c: HTMLCanvasElement, m: Pick<Molde, 'largura' | 'altura' | 'celulas'>, d: DadosCartao) {
  c.width = 1080
  c.height = 1350
  const x = c.getContext('2d')!
  x.fillStyle = '#ebe3f6'
  x.fillRect(0, 0, 1080, 1350)
  // moldura de pixel: sombra dura roxa, painel branco e borda roxa
  x.fillStyle = '#5a189a'
  x.fillRect(76, 76, 960, 860)
  x.fillStyle = '#fff'
  x.fillRect(60, 60, 960, 860)
  x.strokeStyle = '#5a189a'
  x.lineWidth = 8
  x.strokeRect(64, 64, 952, 852)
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
  x.fillStyle = '#2a0d4a'
  x.font = `700 68px ${FONTE_PX}`
  x.fillText(d.nome, 540, 1030, 960)
  x.fillStyle = '#5b4a72'
  x.font = `32px ${FONTE_TEXTO}`
  x.fillText(d.tamanho, 540, 1095, 960)
  x.fillStyle = '#5a189a'
  x.font = `700 90px ${FONTE_PX}`
  x.fillText(d.preco, 540, 1210, 960)
  x.fillStyle = '#2a0d4a'
  x.font = `30px ${FONTE_TEXTO}`
  x.fillText(d.contato, 540, 1290, 960)
}

/** Imagem quadrada 1080 × 1080 para postar: o molde e a marca. */
export function desenharPostagem(c: HTMLCanvasElement, m: Pick<Molde, 'largura' | 'altura' | 'celulas'>, nome: string, tamanho: string) {
  c.width = 1080
  c.height = 1080
  const x = c.getContext('2d')!
  x.fillStyle = '#ebe3f6'
  x.fillRect(0, 0, 1080, 1080)
  x.fillStyle = '#5a189a'
  x.fillRect(66, 66, 960, 780)
  x.fillStyle = '#fff'
  x.fillRect(50, 50, 960, 780)
  x.strokeStyle = '#5a189a'
  x.lineWidth = 8
  x.strokeRect(54, 54, 952, 772)
  const s = Math.min(840 / m.largura, 700 / m.altura)
  const x0 = 530 - (m.largura * s) / 2, y0 = 440 - (m.altura * s) / 2
  m.celulas.forEach((v, i) => {
    if (v < 0) return
    x.strokeStyle = CORES[v].hex
    x.lineWidth = s * 0.34
    x.beginPath()
    x.arc(x0 + (i % m.largura) * s + s / 2, y0 + Math.floor(i / m.largura) * s + s / 2, s * 0.3, 0, 7)
    x.stroke()
  })
  x.textAlign = 'center'
  x.fillStyle = '#2a0d4a'
  x.font = `700 58px ${FONTE_PX}`
  x.fillText(nome, 540, 920, 960)
  x.fillStyle = '#5b4a72'
  x.font = `28px ${FONTE_TEXTO}`
  x.fillText(tamanho, 540, 965, 960)
  x.fillStyle = '#5a189a'
  x.font = `700 32px ${FONTE_PX}`
  x.fillText('Molde feito no Ateliê de Beads · Toca Pixel', 540, 1030, 960)
}
