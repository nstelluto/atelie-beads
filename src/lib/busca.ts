/** Minúsculas e sem acentos, para "coração" e "coracao" darem o mesmo resultado. */
export const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export const lerEtiquetas = (t: string) => [...new Set(t.split(',').map(e => e.trim().slice(0, 30)).filter(Boolean))].slice(0, 8)

export interface Filtro {
  texto: string
  bead: '' | '2.6' | '5'
  cor: string
  /** lado maior em cm; 0 = qualquer */
  maxCm: number
}

export const FILTRO_VAZIO: Filtro = { texto: '', bead: '', cor: '', maxCm: 0 }

export function combina(p: { busca: string; bead: string; cores: string[]; maior_cm: number }, f: Filtro) {
  return (
    normalizar(f.texto).split(/\s+/).every(palavra => p.busca.includes(palavra)) &&
    (!f.bead || p.bead === f.bead) &&
    (!f.cor || p.cores.includes(f.cor)) &&
    (!f.maxCm || p.maior_cm <= f.maxCm)
  )
}
