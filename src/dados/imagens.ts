/** Imagens ficam no navegador, guardadas como texto (data URL). */

/** Diminui a imagem antes de guardar (lado maior de 700 px, fundo branco). */
export function comprimir(origem: HTMLImageElement | HTMLCanvasElement, r?: { x: number; y: number; w: number; h: number } | null): string {
  const { x, y, w, h } = r ?? { x: 0, y: 0, w: origem.width, h: origem.height }
  const k = Math.min(1, 700 / Math.max(w, h))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k))
  c.height = Math.max(1, Math.round(h * k))
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(origem, x, y, w, h, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.85)
}
