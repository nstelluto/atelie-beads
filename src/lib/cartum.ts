import { CORES, hexParaRgb, lab, type RGB } from './cores'
import { diferenca, escolherCores } from './paleta'
import type { Pixels } from './imagem'

/**
 * Transforma a foto num desenho de cores chapadas:
 * 1. alisa texturas sem borrar os contornos; 2. cada quadradinho fica com a cor que predomina;
 * 3. traços e pontos pequenos (olhos, boca, fios, costuras) são recolocados por cima.
 */

const coresLab = CORES.map(c => lab(hexParaRgb(c.hex)))
const luz = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b

interface Trabalho { w: number; h: number; rgb: Float32Array; dentro: Uint8Array }

/** Reamostra o recorte com `s` pontos por quadradinho. */
function reamostrar(img: Pixels, c: { x: number; y: number; w: number; h: number }, w: number, h: number): Trabalho {
  const rgb = new Float32Array(w * h * 3), dentro = new Uint8Array(w * h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const xa = c.x + Math.floor((i * c.w) / w), xb = Math.max(xa + 1, c.x + Math.floor(((i + 1) * c.w) / w))
      const ya = c.y + Math.floor((j * c.h) / h), yb = Math.max(ya + 1, c.y + Math.floor(((j + 1) * c.h) / h))
      let n = 0, total = 0, r = 0, g = 0, b = 0
      for (let y = ya; y < yb; y++)
        for (let x = xa; x < xb; x++) {
          total++
          const o = (y * img.width + x) * 4
          if (img.data[o + 3] <= 127) continue
          n++; r += img.data[o]; g += img.data[o + 1]; b += img.data[o + 2]
        }
      if (n < total * 0.5) continue
      const p = j * w + i
      dentro[p] = 1
      rgb[p * 3] = r / n; rgb[p * 3 + 1] = g / n; rgb[p * 3 + 2] = b / n
    }
  return { w, h, rgb, dentro }
}

/** Foto apagada ou escura: estica a luz entre o ponto mais escuro e o mais claro. */
function clarear(t: Trabalho) {
  const valores: number[] = []
  for (let p = 0; p < t.dentro.length; p++) if (t.dentro[p]) valores.push(luz(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2]))
  if (valores.length < 50) return
  valores.sort((a, b) => a - b)
  const baixo = valores[Math.floor(valores.length * 0.01)], alto = valores[Math.floor(valores.length * 0.99)]
  if (alto - baixo < 60) return // imagem quase lisa: não há o que esticar
  if (alto >= 165) return // só mexe em foto realmente escura: mexer nas outras muda as cores
  const ganho = Math.min(1.35, 215 / (alto - baixo))
  const piso = Math.min(baixo, 25)
  for (let k = 0; k < t.rgb.length; k++) t.rgb[k] = Math.min(255, Math.max(0, (t.rgb[k] - baixo) * ganho + piso))
}

/** Filtro bilateral: faz a média só com os vizinhos de cor parecida. */
function alisar(t: Trabalho, raio: number): Float32Array {
  let origem = t.rgb
  for (let vez = 0; vez < 2; vez++) {
    const destino = new Float32Array(origem.length)
    for (let y = 0; y < t.h; y++)
      for (let x = 0; x < t.w; x++) {
        const p = y * t.w + x
        if (!t.dentro[p]) continue
        const r0 = origem[p * 3], g0 = origem[p * 3 + 1], b0 = origem[p * 3 + 2]
        let soma = 0, r = 0, g = 0, b = 0
        for (let dy = -raio; dy <= raio; dy += 2) {
          const ny = y + dy
          if (ny < 0 || ny >= t.h) continue
          for (let dx = -raio; dx <= raio; dx += 2) {
            const nx = x + dx, q = ny * t.w + nx
            if (nx < 0 || nx >= t.w || !t.dentro[q]) continue
            const dr = origem[q * 3] - r0, dg = origem[q * 3 + 1] - g0, db = origem[q * 3 + 2] - b0
            const peso = Math.exp(-(dr * dr + dg * dg + db * db) / 2400)
            soma += peso; r += origem[q * 3] * peso; g += origem[q * 3 + 1] * peso; b += origem[q * 3 + 2] * peso
          }
        }
        destino[p * 3] = r / soma; destino[p * 3 + 1] = g / soma; destino[p * 3 + 2] = b / soma
      }
    origem = destino
  }
  return origem
}

/** +1: mais escuro que o entorno (traço). -1: bem mais claro (brilho no olho, dente). 2: bem mais rosado (lábio, língua). 3: bem mais colorido (íris, enfeite). */
function detalhes(t: Trabalho, raio: number): Int8Array {
  const { w, h } = t
  // somas acumuladas para a média da vizinhança
  const soma = new Float64Array((w + 1) * (h + 1)), conta = new Float64Array((w + 1) * (h + 1))
  const l = new Float32Array(w * h)
  const vermelho = new Float64Array((w + 1) * (h + 1))
  const cor = new Float64Array((w + 1) * (h + 1))
  const croma = (p: number) => Math.max(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2]) - Math.min(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2])
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x, i = (y + 1) * (w + 1) + x + 1
      l[p] = luz(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2])
      soma[i] = (t.dentro[p] ? l[p] : 0) + soma[i - 1] + soma[i - w - 1] - soma[i - w - 2]
      vermelho[i] = (t.dentro[p] ? t.rgb[p * 3] - t.rgb[p * 3 + 1] : 0) + vermelho[i - 1] + vermelho[i - w - 1] - vermelho[i - w - 2]
      cor[i] = (t.dentro[p] ? croma(p) : 0) + cor[i - 1] + cor[i - w - 1] - cor[i - w - 2]
      conta[i] = t.dentro[p] + conta[i - 1] + conta[i - w - 1] - conta[i - w - 2]
    }
  const area = (a: Float64Array, x0: number, y0: number, x1: number, y1: number) =>
    a[y1 * (w + 1) + x1] - a[y0 * (w + 1) + x1] - a[y1 * (w + 1) + x0] + a[y0 * (w + 1) + x0]
  const saida = new Int8Array(w * h)
  // branco de dente ou de olho: claro e quase sem cor
  const semCor = (p: number) => Math.max(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2]) - Math.min(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2]) < 36
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      if (!t.dentro[p]) continue
      const x0 = Math.max(0, x - raio), y0 = Math.max(0, y - raio), x1 = Math.min(w, x + raio + 1), y1 = Math.min(h, y + raio + 1)
      const media = area(soma, x0, y0, x1, y1) / area(conta, x0, y0, x1, y1)
      if (media - l[p] > 24 && l[p] < media * 0.76) saida[p] = 1
      else if (l[p] > 55 && croma(p) - area(cor, x0, y0, x1, y1) / area(conta, x0, y0, x1, y1) > 24 && croma(p) > 0.4 * Math.max(t.rgb[p * 3], t.rgb[p * 3 + 1], t.rgb[p * 3 + 2])) saida[p] = 3
      else if (l[p] - media > 70 || (l[p] - media > 34 && l[p] > 150 && semCor(p))) saida[p] = -1
      else if (t.rgb[p * 3] - t.rgb[p * 3 + 1] - area(vermelho, x0, y0, x1, y1) / area(conta, x0, y0, x1, y1) > 22) saida[p] = 2
    }
  return saida
}

export function desenharCartum(img: Pixels, caixa: { x: number; y: number; w: number; h: number }, largura: number, altura: number, permitidas: number[], maxCores: number) {
  const s = Math.max(3, Math.min(8, Math.floor(480 / Math.max(largura, altura))))
  const t = reamostrar(img, caixa, largura * s, altura * s)
  clarear(t)
  const liso = alisar(t, s)
  const marca = detalhes(t, Math.round(s * 2))

  // o que há dentro de cada quadradinho
  const quadros = Array.from({ length: largura * altura }, (_, k) => {
    const x0 = (k % largura) * s, y0 = Math.floor(k / largura) * s
    const pontos: number[] = [], escuros: number[] = [], claros: number[] = [], rosados: number[] = [], coloridos: number[] = []
    for (let y = y0; y < y0 + s; y++)
      for (let x = x0; x < x0 + s; x++) {
        const p = y * t.w + x
        if (!t.dentro[p]) continue
        pontos.push(p)
        if (marca[p] === 1) escuros.push(p)
        else if (marca[p] === -1) claros.push(p)
        else if (marca[p] === 2) rosados.push(p)
        else if (marca[p] === 3) coloridos.push(p)
      }
    return pontos.length < s * s * 0.45 ? null : { pontos, escuros, claros, rosados, coloridos }
  })
  const media = (fonte: Float32Array, pontos: number[]): RGB =>
    [0, 1, 2].map(i => pontos.reduce((soma, p) => soma + fonte[p * 3 + i], 0) / pontos.length) as RGB

  // traço: ocupa um bom pedaço do quadradinho. brilho: um pouco menos
  const detalhe = quadros.map(q => {
    if (!q) return null
    if (q.coloridos.length >= s * s * 0.35) return media(t.rgb, q.coloridos)
    if (q.escuros.length >= s * s * 0.18) {
      // o terço mais escuro dá a cor do traço, para o olho não virar um tom médio
      const ordem = [...q.escuros].sort((a, b) => luz(t.rgb[a * 3], t.rgb[a * 3 + 1], t.rgb[a * 3 + 2]) - luz(t.rgb[b * 3], t.rgb[b * 3 + 1], t.rgb[b * 3 + 2]))
      return media(t.rgb, ordem.slice(0, Math.ceil(ordem.length / 3)))
    }
    if (q.claros.length >= s * s * 0.25) return media(t.rgb, q.claros)
    if (q.rosados.length >= s * s * 0.3) return media(t.rgb, q.rosados)
    return null
  })
  const paraPaleta = quadros.map((q, k) => detalhe[k] ?? (q && media(liso, q.pontos)))
  // os detalhes ocupam poucos quadradinhos: pesam mais para não ficarem sem cor própria
  const reforco = quadros.flatMap((q, k) => (q && q.coloridos.length >= s * s * 0.35 ? Array(12).fill(detalhe[k]) : []))
  const paleta = escolherCores([...paraPaleta, ...reforco], permitidas, maxCores)

  const cache = new Map<number, number>()
  const perto = (r: number, g: number, b: number) => {
    const chave = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2)
    let v = cache.get(chave)
    if (v === undefined) {
      const l = lab([r, g, b])
      v = paleta.reduce((m, i) => (diferenca(l, coresLab[i]) < diferenca(l, coresLab[m]) ? i : m), paleta[0])
      cache.set(chave, v)
    }
    return v
  }

  const protegidas = new Set<number>()
  const celulas = quadros.map((q, k) => {
    if (!q) return -1
    const d = detalhe[k]
    if (d) { protegidas.add(k); return perto(d[0], d[1], d[2]) }
    // a cor que mais aparece, não a média: evita tons "sujos" nas bordas
    const votos = new Map<number, number>()
    for (const p of q.pontos) { const v = perto(liso[p * 3], liso[p * 3 + 1], liso[p * 3 + 2]); votos.set(v, (votos.get(v) ?? 0) + 1) }
    let melhor = -1, n = 0
    votos.forEach((total, v) => { if (total > n) { n = total; melhor = v } })
    return melhor
  })
  return { celulas, lidas: paraPaleta, protegidas }
}
