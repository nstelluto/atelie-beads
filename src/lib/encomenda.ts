import { cm, numero, reais, type Bead } from './preco'

export interface DadosEncomenda { nome: string; largura: number; altura: number; bead: Bead; total: number; cores: number; preco: number }

/** Texto pronto para colar na conversa com a Toca Pixel. */
export function mensagemEncomenda(d: DadosEncomenda): string {
  const nome = d.nome.trim() || 'Peça de beads'
  return [
    'Oi, Toca Pixel! Montei este molde no Ateliê de Beads e quero encomendar:',
    `Peça: ${nome}`,
    `Tamanho: ${numero(cm(d.largura, d.bead))} × ${numero(cm(d.altura, d.bead))} cm (beads de ${d.bead === '5' ? '5 mm' : '2,6 mm'})`,
    `${d.total} beads, ${d.cores} cores`,
    `Preço sugerido pelo app: ${reais(d.preco)}`,
    'Vou mandar a imagem junto com esta mensagem.',
  ].join('\n')
}
