export interface Edicao { celulas: number[]; passado: number[][] }

const LIMITE = 50

/** `mesmoTraco`: continuação de um arrasto, não vira um passo novo. */
export function registrar(e: Edicao, celulas: number[], mesmoTraco = false): Edicao {
  if (celulas === e.celulas) return e
  return { celulas, passado: mesmoTraco && e.passado.length ? e.passado : [...e.passado, e.celulas].slice(-LIMITE) }
}

export function desfazer(e: Edicao): Edicao {
  const anterior = e.passado[e.passado.length - 1]
  return anterior ? { celulas: anterior, passado: e.passado.slice(0, -1) } : e
}
