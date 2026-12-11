import { limitarCores, maisProxima, type RGB } from './cores'

/** Mesmo formato do ImageData do navegador, para poder testar sem navegador. */
export interface Pixels { data: Uint8ClampedArray; width: number; height: number }

export interface Opcoes {
  removerFundo: boolean
  tolerancia: number
  maxCores: number
  modo: 'desenho' | 'foto'
  permitidas: number[]
}

export type Tamanho = { tipo: 'auto' } | { tipo: 'largura'; valor: number } | { tipo: 'altura'; valor: number }

export interface Molde {
  largura: number
  altura: number
  /** índice em CORES, ou -1 para vazio */
  celulas: number[]
  /** cor lida da imagem em cada quadradinho */
  lidas: (RGB | null)[]
  /** true quando cada quadradinho da imagem virou um bead */
  contado: boolean
  temGrade: boolean
}

const LARGURA_PADRAO = 16
const dif2 = (a: ArrayLike<number>, i: number, b: ArrayLike<number>) =>
  (a[i] - b[0]) ** 2 + (a[i + 1] - b[1]) ** 2 + (a[i + 2] - b[2]) ** 2

/** Apaga o fundo a partir das bordas (devolve uma cópia). */
export function removerFundo({ data, width: w, height: h }: Pixels, tolerancia: number): Pixels {
  const d = new Uint8ClampedArray(data)
  const t = (tolerancia * 2.2) ** 2
  const cantos = [0, w - 1, (h - 1) * w, w * h - 1]
    .filter(i => data[i * 4 + 3] > 127)
    .map(i => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]])
  const visto = new Uint8Array(w * h)
  const fila: number[] = []
  for (let i = 0; i < w; i++) fila.push(i, (h - 1) * w + i)
  for (let j = 0; j < h; j++) fila.push(j * w, j * w + w - 1)
  while (fila.length) {
    const i = fila.pop()!
    if (visto[i]) continue
    visto[i] = 1
    const o = i * 4
    if (d[o + 3] > 127 && !cantos.some(c => dif2(d, o, c) <= t)) continue
    d[o + 3] = 0
    const x = i % w
    if (x > 0) fila.push(i - 1)
    if (x < w - 1) fila.push(i + 1)
    if (i >= w) fila.push(i - w)
    if (i < w * (h - 1)) fila.push(i + w)
  }
  return { data: d, width: w, height: h }
}

/** Retângulo que contém tudo o que não é transparente. */
export function caixa({ data, width: w, height: h }: Pixels) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 127) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1 }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

export interface Grade { passo: number; ox: number; oy: number }

/** Acha o tamanho do quadradinho quando a imagem já é pixel art ou um molde. */
export function detectarGrade({ data: d, width: w, height: h }: Pixels): Grade | null {
  const ex = new Float64Array(w), ey = new Float64Array(h)
  const borda = (a: number, b: number) => {
    const v = Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) + Math.abs(d[a + 3] - d[b + 3])
    return v > 45 ? v : 0
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      if (x) ex[x] += borda(o, o - 4)
      if (y) ey[y] += borda(o, o - w * 4)
    }
  const picos = (e: Float64Array) => {
    const lista: [number, number][] = []
    let total = 0
    e.forEach((v, i) => { if (v) { lista.push([i, v]); total += v } })
    return { lista, total }
  }
  const X = picos(ex), Y = picos(ey)
  if (X.lista.length < 4 || Y.lista.length < 4) return null
  const ritmo = (A: ReturnType<typeof picos>, p: number) => {
    let c = 0, s = 0
    for (const [i, v] of A.lista) { const a = (2 * Math.PI * i) / p; c += v * Math.cos(a); s += v * Math.sin(a) }
    return { forca: Math.hypot(c, s) / A.total, origem: ((Math.atan2(s, c) / (2 * Math.PI)) * p + p) % p }
  }
  const testes: [number, number][] = []
  for (let p = 4; p <= Math.min(w, h) / 4; p += p < 20 ? 0.02 : 0.05)
    testes.push([p, (ritmo(X, p).forca + ritmo(Y, p).forca) / 2])
  const melhor = testes.reduce((m, t) => Math.max(m, t[1]), 0)
  if (melhor < 0.65) return null
  let i = testes.length - 1
  while (testes[i][1] < melhor * 0.85) i--
  while (i > 0 && testes[i - 1][1] > testes[i][1]) i--
  const passo = testes[i][0]
  return { passo, ox: ritmo(X, passo).origem, oy: ritmo(Y, passo).origem }
}

type Amostra = { largura: number; altura: number; lidas: (RGB | null)[] }

/** Um quadradinho da imagem vira um bead. */
function lerGrade({ data: d, width: w, height: h }: Pixels, g: Grade, op: Opcoes): Amostra | null {
  const p = g.passo
  let x0 = g.ox, y0 = g.oy
  while (x0 - p > -p * 0.3) x0 -= p
  while (y0 - p > -p * 0.3) y0 -= p
  const nx = Math.floor((w - x0) / p + 0.3), ny = Math.floor((h - y0) / p + 0.3)
  const mediana = (a: number[]) => a.sort((u, v) => u - v)[a.length >> 1]
  const grade: (RGB | null)[] = []
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const R: number[] = [], G: number[] = [], B: number[] = []
      let total = 0
      for (let v = 0.25; v <= 0.76; v += 0.1)
        for (let u = 0.25; u <= 0.76; u += 0.1) {
          const x = Math.min(w - 1, Math.max(0, Math.floor(x0 + (i + u) * p)))
          const y = Math.min(h - 1, Math.max(0, Math.floor(y0 + (j + v) * p)))
          const o = (y * w + x) * 4
          total++
          if (d[o + 3] > 127) { R.push(d[o]); G.push(d[o + 1]); B.push(d[o + 2]) }
        }
      grade.push(R.length < total / 2 ? null : [mediana(R), mediana(G), mediana(B)])
    }
  if (op.removerFundo) {
    const t = (op.tolerancia * 2.2) ** 2
    const cantos = [grade[0], grade[nx - 1], grade[(ny - 1) * nx], grade[nx * ny - 1]].filter((c): c is RGB => !!c)
    // só considera fundo se pelo menos 3 cantos tiverem a mesma cor
    const fundo = cantos.filter(r => cantos.filter(c => dif2(c, 0, r) <= t).length >= 3)
    const fila: number[] = [], visto = new Set<number>()
    for (let i = 0; i < nx; i++) fila.push(i, (ny - 1) * nx + i)
    for (let j = 0; j < ny; j++) fila.push(j * nx, j * nx + nx - 1)
    while (fila.length) {
      const k = fila.pop()!
      if (visto.has(k)) continue
      visto.add(k)
      const c = grade[k]
      if (c && !fundo.some(r => dif2(c, 0, r) <= t)) continue
      grade[k] = null
      const x = k % nx
      if (x > 0) fila.push(k - 1)
      if (x < nx - 1) fila.push(k + 1)
      if (k >= nx) fila.push(k - nx)
      if (k < nx * (ny - 1)) fila.push(k + nx)
    }
  }
  let a = nx, b = ny, e = -1, f = -1
  grade.forEach((c, k) => {
    if (!c) return
    const i = k % nx, j = Math.floor(k / nx)
    a = Math.min(a, i); e = Math.max(e, i); b = Math.min(b, j); f = Math.max(f, j)
  })
  if (e < 0) return null
  const largura = e - a + 1, altura = f - b + 1
  if (largura > 200 || altura > 250) return null
  const lidas: (RGB | null)[] = []
  for (let j = b; j <= f; j++) for (let i = a; i <= e; i++) lidas.push(grade[j * nx + i])
  return { largura, altura, lidas }
}

/** Reduz uma imagem comum para o número de beads pedido. */
function reduzir(img: Pixels, tamanho: Tamanho, modo: Opcoes['modo']): Amostra {
  const { data: d, width: w } = img
  const c = caixa(img)
  const proporcao = c.h / c.w
  const limita = (v: number, max: number) => Math.min(max, Math.max(3, Math.round(v) || LARGURA_PADRAO))
  let largura = LARGURA_PADRAO, altura = 0
  if (tamanho.tipo === 'largura') largura = limita(tamanho.valor, 200)
  if (tamanho.tipo === 'altura') { altura = limita(tamanho.valor, 250); largura = limita(altura / proporcao, 200) }
  if (!altura) altura = Math.max(1, Math.round(largura * proporcao))
  if (altura > 250) { altura = 250; largura = Math.max(1, Math.round(altura / proporcao)) }

  const lidas: (RGB | null)[] = []
  for (let j = 0; j < altura; j++)
    for (let i = 0; i < largura; i++) {
      const xa = c.x + Math.floor((i * c.w) / largura), xb = Math.max(xa + 1, c.x + Math.floor(((i + 1) * c.w) / largura))
      const ya = c.y + Math.floor((j * c.h) / altura), yb = Math.max(ya + 1, c.y + Math.floor(((j + 1) * c.h) / altura))
      let n = 0, total = 0, escuros = 0
      const soma = [0, 0, 0]
      const tons = new Map<number, number[]>()
      for (let y = ya; y < yb; y++)
        for (let x = xa; x < xb; x++) {
          total++
          const o = (y * w + x) * 4
          if (d[o + 3] <= 127) continue
          n++
          soma[0] += d[o]; soma[1] += d[o + 1]; soma[2] += d[o + 2]
          if (Math.max(d[o], d[o + 1], d[o + 2]) < 70) escuros++
          const chave = (d[o] >> 5) * 64 + (d[o + 1] >> 5) * 8 + (d[o + 2] >> 5)
          const z = tons.get(chave) ?? [0, 0, 0, 0]
          z[0]++; z[1] += d[o]; z[2] += d[o + 1]; z[3] += d[o + 2]
          tons.set(chave, z)
        }
      if (n < total * 0.45) { lidas.push(null); continue }
      if (modo === 'foto') { lidas.push([soma[0] / n, soma[1] / n, soma[2] / n]); continue }
      let lista = [...tons.values()]
      if (escuros > n * 0.3) {
        const contorno = lista.filter(z => Math.max(z[1], z[2], z[3]) / z[0] < 70)
        if (contorno.length) lista = contorno
      }
      const top = lista.reduce((p, q) => (q[0] > p[0] ? q : p))
      lidas.push([top[1] / top[0], top[2] / top[0], top[3] / top[0]])
    }
  return { largura, altura, lidas }
}

export function gerarMolde(original: Pixels, tamanho: Tamanho, op: Opcoes): Molde {
  const grade = detectarGrade(original)
  let amostra = tamanho.tipo === 'auto' && grade ? lerGrade(original, grade, op) : null
  const contado = !!amostra
  amostra ??= reduzir(op.removerFundo ? removerFundo(original, op.tolerancia) : original, tamanho, op.modo)
  const permitidas = op.permitidas.length ? op.permitidas : [0]
  const cache = new Map<string, number>()
  const celulas = amostra.lidas.map(rgb => {
    if (!rgb) return -1
    const chave = rgb.map(Math.round).join()
    let v = cache.get(chave)
    if (v === undefined) { v = maisProxima(rgb, permitidas); cache.set(chave, v) }
    return v
  })
  return { ...amostra, celulas: limitarCores(celulas, op.maxCores), contado, temGrade: !!grade }
}
