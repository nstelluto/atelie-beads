import type { Recorte } from '../components/UploadImagem'

type Imagem = HTMLImageElement | HTMLCanvasElement

/** Pixels da imagem (ou do recorte), com o lado maior em no máximo 1200. */
export function lerPixels(img: Imagem, r: Recorte | null): ImageData {
  const { x, y, w, h } = r ?? { x: 0, y: 0, w: img.width, h: img.height }
  const k = Math.min(1, 1200 / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k))
  c.height = Math.max(1, Math.round(h * k))
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, x, y, w, h, 0, 0, c.width, c.height)
  return ctx.getImageData(0, 0, c.width, c.height)
}
