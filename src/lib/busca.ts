/** Minúsculas e sem acentos, para "coração" e "coracao" darem o mesmo resultado. */
export const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export const lerEtiquetas = (t: string) => [...new Set(t.split(',').map(e => e.trim().slice(0, 30)).filter(Boolean))].slice(0, 8)
