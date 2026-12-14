import type { Bead } from '../lib/preco'

export interface Peca { id: string; nome: string; bead: Bead; largura: number; altura: number; celulas: number[]; total: number; preco: number; etiquetas?: string[]; imagem?: string | null }
export interface Estoque { id: string; codigo: string; bead: Bead; quantidade: number }

export interface Tabelas { pecas: Peca; estoque: Estoque }
