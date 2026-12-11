export interface Carteira { saldo: number; fotos: string[] }

export const CARTEIRA_NOVA: Carteira = { saldo: 4, fotos: [] }

/** 1 ponto por foto nova. Ajustar a mesma foto não gasta de novo. */
export function gastar(c: Carteira, foto: string): Carteira {
  if (c.fotos.includes(foto)) return c
  if (c.saldo < 1) throw new Error('Seus pontos acabaram.')
  return { saldo: c.saldo - 1, fotos: [...c.fotos, foto] }
}
