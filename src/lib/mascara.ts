import type { Pixels } from './imagem'

/** Torna transparente o que a máscara (0 = fundo, 1 = assunto) marcou como fundo. */
export function aplicarMascara({ data, width, height }: Pixels, mascara: Float32Array, mw: number, mh: number): Pixels {
  const d = new Uint8ClampedArray(data)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (mascara[Math.floor((y * mh) / height) * mw + Math.floor((x * mw) / width)] < 0.5) d[(y * width + x) * 4 + 3] = 0
  return { data: d, width, height }
}
