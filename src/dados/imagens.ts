import { supabase } from './supabase'

/**
 * No navegador, a "referência" da imagem é ela mesma (data URL).
 * No Supabase, é o caminho do arquivo dentro do depósito privado "imagens".
 */
export async function enviarImagem(dataUrl: string): Promise<string> {
  if (!supabase) return dataUrl
  const { data } = await supabase.auth.getUser()
  if (!data.user) throw new Error('Entre na sua conta para salvar.')
  const arquivo = await (await fetch(dataUrl)).blob()
  const caminho = `${data.user.id}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from('imagens').upload(caminho, arquivo, { contentType: 'image/jpeg' })
  if (error) throw new Error(error.message)
  return caminho
}

export async function urlImagem(ref: string): Promise<string | null> {
  if (!supabase || ref.startsWith('data:')) return ref
  const { data } = await supabase.storage.from('imagens').createSignedUrl(ref, 3600)
  return data?.signedUrl ?? null
}

export async function apagarImagem(ref: string): Promise<void> {
  if (!supabase || ref.startsWith('data:')) return
  const { error } = await supabase.storage.from('imagens').remove([ref])
  if (error) throw new Error(error.message)
}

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
