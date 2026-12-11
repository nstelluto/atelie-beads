import type { Bead } from '../lib/preco'

export interface Peca { id: string; nome: string; bead: Bead; largura: number; altura: number; celulas: number[]; total: number; preco: number; etiquetas?: string[]; imagem?: string | null }
export interface Estoque { id: string; codigo: string; bead: Bead; quantidade: number }

export interface Tabelas { pecas: Peca; estoque: Estoque }

export interface Perfil { nome: string; bio: string }

/** Só o que é público: preço e estoque nunca entram aqui. */
export interface Publicacao {
  id: string
  user_id: string
  peca_id: string
  titulo: string
  etiquetas: string[]
  busca: string
  bead: Bead
  largura: number
  altura: number
  maior_cm: number
  celulas: number[]
  total: number
  cores: string[]
  imagem: string | null
  autor: string
}
