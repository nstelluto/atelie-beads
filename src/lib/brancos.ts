import type { Pixels } from './imagem'

const rampa = (v: number, de: number, ate: number) => Math.min(1, Math.max(0, (v - de) / (ate - de)))

/**
 * Tira o amarelado que um reflexo quente deixa no que é branco (pelo, roupa).
 * Só mexe em tons claros e pouco coloridos; use quando houver branco de verdade na foto,
 * porque também clareia tons de pele muito claros.
 */
export function branquear({ data, width, height }: Pixels): Pixels {
  const d = new Uint8ClampedArray(data)
  for (let o = 0; o < d.length; o += 4) {
    const r = data[o], g = data[o + 1], b = data[o + 2]
    if (!(r >= g && g >= b)) continue
    const luz = 0.299 * r + 0.587 * g + 0.114 * b
    // reflexo quente puxa para o amarelo; rosa (focinho, orelha) tem o verde perto do azul
    const amarelado = rampa((g - b) / (r - b || 1), 0.2, 0.4)
    const forca = rampa(luz, 130, 165) * (1 - rampa(r - b, 55, 80)) * amarelado
    if (!forca) continue
    const alvo = Math.min(255, r * 0.35 + g * 0.65 + (r - b) * 0.25)
    for (let i = 0; i < 3; i++) d[o + i] = data[o + i] + (alvo - data[o + i]) * forca * 0.85
  }
  return { data: d, width, height }
}
