import type { Pixels } from './imagem'

/**
 * Acha o rosto de um gato de frente (detector Haar do OpenCV, ver ia/LICENCA-rosto-de-gato.txt)
 * e, dentro dele, onde ficam os olhos e o nariz.
 */
export interface Cascata {
  janela: number
  /** cada atributo: [x, y, largura, altura, peso] repetido */
  atributos: number[][]
  /** cada estágio: [limite, [atributo, limiar, se menor, se maior, ...]] */
  estagios: (number | number[])[][]
}
export interface Rosto { x: number; y: number; w: number; h: number }
export interface Ponto { x: number; y: number }
export type CorIris = 'Verde' | 'Amarelo' | 'Azul' | 'Castanho'

function cinza({ data, width, height }: Pixels, w: number, h: number): Float64Array {
  const g = new Float64Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const xa = Math.floor((x * width) / w), xb = Math.max(xa + 1, Math.floor(((x + 1) * width) / w))
      const ya = Math.floor((y * height) / h), yb = Math.max(ya + 1, Math.floor(((y + 1) * height) / h))
      let s = 0
      for (let j = ya; j < yb; j++)
        for (let i = xa; i < xb; i++) { const o = (j * width + i) * 4; s += 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2] }
      g[y * w + x] = s / ((xb - xa) * (yb - ya))
    }
  return g
}

/** Espalha os tons de cinza, como o detector espera. */
function equalizar(g: Float64Array) {
  const conta = new Array<number>(256).fill(0)
  for (const v of g) conta[Math.min(255, Math.round(v))]++
  let acumulado = 0
  const primeiro = conta.find(n => n > 0) ?? 0
  const mapa = conta.map(n => { acumulado += n; return g.length === primeiro ? 0 : Math.max(0, Math.round(((acumulado - primeiro) * 255) / (g.length - primeiro))) })
  return g.map(v => mapa[Math.min(255, Math.round(v))])
}

function procurar(base: Pixels, c: Cascata, escala: number): Rosto[] {
  const w = Math.round(base.width / escala), h = Math.round(base.height / escala), n = c.janela
  if (w < n || h < n) return []
  const g = equalizar(cinza(base, w, h))
  const W = w + 1
  const soma = new Float64Array(W * (h + 1)), quad = new Float64Array(W * (h + 1))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = g[y * w + x], i = (y + 1) * W + x + 1
      soma[i] = v + soma[i - 1] + soma[i - W] - soma[i - W - 1]
      quad[i] = v * v + quad[i - 1] + quad[i - W] - quad[i - W - 1]
    }
  const area = (a: Float64Array, x: number, y: number, l: number, t: number) => a[(y + t) * W + x + l] - a[y * W + x + l] - a[(y + t) * W + x] + a[y * W + x]
  const achados: Rosto[] = []
  const passo = escala > 2 ? 1 : 2
  for (let y = 0; y + n <= h; y += passo)
    janela: for (let x = 0; x + n <= w; x += passo) {
      const dentro = (n - 2) * (n - 2)
      const s = area(soma, x + 1, y + 1, n - 2, n - 2)
      const variancia = dentro * area(quad, x + 1, y + 1, n - 2, n - 2) - s * s
      const norma = variancia > 0 ? Math.sqrt(variancia) : 1
      for (const [limite, fracos] of c.estagios as [number, number[]][]) {
        let total = 0
        for (let k = 0; k < fracos.length; k += 4) {
          const a = c.atributos[fracos[k]]
          let valor = 0
          for (let r = 0; r < a.length; r += 5) valor += a[r + 4] * area(soma, x + a[r], y + a[r + 1], a[r + 2], a[r + 3])
          total += valor < fracos[k + 1] * norma ? fracos[k + 2] : fracos[k + 3]
        }
        if (total < limite - 1e-5) continue janela
      }
      achados.push({ x: x * escala, y: y * escala, w: n * escala, h: n * escala })
    }
  return achados
}

/** O maior rosto confirmado por várias janelas parecidas, ou null. */
export function detectarRosto(img: Pixels, c: Cascata): Rosto | null {
  const lado = 400
  const k = Math.max(img.width, img.height) / lado
  const w = Math.round(img.width / k), h = Math.round(img.height / k)
  const g = cinza(img, w, h)
  const data = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < w * h; i++) data.set([g[i], g[i], g[i], 255], i * 4)
  const base: Pixels = { data, width: w, height: h }

  // um rosto que vale a pena desenhar ocupa pelo menos um quarto do menor lado
  const minimo = Math.max(c.janela, Math.min(w, h) * 0.25)
  const achados: Rosto[] = []
  for (let e = minimo / c.janela; c.janela * e <= Math.min(w, h); e *= 1.08) achados.push(...procurar(base, c, e))

  const grupos: Rosto[][] = []
  for (const r of achados) {
    const g = grupos.find(g => Math.abs(g[0].x - r.x) < g[0].w * 0.2 && Math.abs(g[0].y - r.y) < g[0].w * 0.2 && Math.abs(g[0].w - r.w) < g[0].w * 0.3)
    if (g) g.push(r)
    else grupos.push([r])
  }
  const bons = grupos.filter(g => g.length >= 4).sort((a, b) => b.length - a.length)
  if (!bons.length) return null
  const media = (f: (r: Rosto) => number) => bons[0].reduce((s, r) => s + f(r), 0) / bons[0].length
  return { x: media(r => r.x) * k, y: media(r => r.y) * k, w: media(r => r.w) * k, h: media(r => r.h) * k }
}

export function detalhesDoGato(img: Pixels, rosto: Rosto): { olhos: Ponto[]; iris: CorIris; focinho: Ponto | null } {
  const rgb = (x: number, y: number) => {
    const o = (Math.min(img.height - 1, Math.max(0, Math.round(y))) * img.width + Math.min(img.width - 1, Math.max(0, Math.round(x)))) * 4
    return [img.data[o], img.data[o + 1], img.data[o + 2]]
  }
  const luz = (c: number[]) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]
  const passo = Math.max(1, rosto.w / 100)
  /** pontos de um anel entre dois raios */
  const disco = (cx: number, cy: number, de: number, ate: number) => {
    const v: number[][] = []
    for (let y = -ate; y <= ate; y += passo) for (let x = -ate; x <= ate; x += passo) { const d = Math.hypot(x, y); if (d >= de && d <= ate) v.push(rgb(cx + x, cy + y)) }
    return v
  }
  const media = (v: number[]) => v.reduce((s, n) => s + n, 0) / (v.length || 1)
  const R = rosto.w * 0.065 // raio da íris

  // olho: íris mais clara que a pupila no meio. Procura numa faixa larga de cada lado
  // (olhos de gato costumam ficar bem perto das laterais) e prefere, de leve, o lugar mais comum.
  // Para cada altura guarda o melhor ponto de cada lado; depois escolhe o par com mais nota
  // e menos diferença de altura entre os dois olhos.
  type Candidato = { x: number; y: number; dy: number; nota: number }
  const lados = [0.31, 0.69].map(fx => {
    const ex = rosto.x + rosto.w * fx, ey = rosto.y + rosto.h * 0.43
    const porAltura: Candidato[] = []
    for (let dy = -0.1; dy <= 0.1; dy += 0.012) {
      let melhor: Candidato = { x: ex, y: ey + dy * rosto.h, dy, nota: 6 }
      for (let dx = -0.17; dx <= 0.17; dx += 0.012) {
        const x = ex + dx * rosto.w, y = ey + dy * rosto.h
        const pupila = media(disco(x, y, 0, R * 0.35).map(luz))
        const anel = disco(x, y, R * 0.55, R)
        const iris = anel.map(luz).sort((a, b) => a - b)
        const q = (f: number) => iris[Math.min(iris.length - 1, Math.floor(iris.length * f))]
        // a íris é de um tom só e tem cor; a beira de uma mancha branca tem metade clara, metade escura, e é sem cor
        const mistura = Math.max(0, q(0.9) - q(0.25) - 40)
        const cor = media(anel.map(c => Math.max(...c) - Math.min(...c)))
        const n = (q(0.25) - pupila - 0.7 * mistura) * (0.5 + Math.min(1, cor / 25)) * Math.exp(-(dx * dx + dy * dy) / 0.03)
        if (n > melhor.nota) melhor = { x, y, dy, nota: n }
      }
      porAltura.push(melhor)
    }
    return porAltura
  })
  let par: [Candidato, Candidato] = [lados[0][Math.floor(lados[0].length / 2)], lados[1][Math.floor(lados[1].length / 2)]]
  let melhorPar = -Infinity
  for (const e of lados[0])
    for (const d of lados[1]) {
      const total = e.nota + d.nota - 600 * Math.abs(e.dy - d.dy)
      if (total > melhorPar) { melhorPar = total; par = [e, d] }
    }
  const reserva = par.map(c => ({ x: c.x, y: c.y }))

  // olho pela cor: íris verde, amarela ou azul apagada, num rosto escuro ou branco (sem cor).
  // Junta os pontos com cor em manchas e fica com a maior de cada lado, perto de onde olhos costumam ficar.
  const manchas = (() => {
    const L = Math.max(40, Math.round(rosto.w / passo)), C = Math.max(40, Math.round(rosto.h / passo))
    const marca = new Uint8Array(L * C)
    const aqui = (i: number, j: number) => ({ x: rosto.x + ((i + 0.5) / L) * rosto.w, y: rosto.y + ((j + 0.5) / C) * rosto.h })
    for (let j = 0; j < C; j++)
      for (let i = 0; i < L; i++) {
        const fy = (j + 0.5) / C
        if (fy < 0.25 || fy > 0.62) continue
        const p = aqui(i, j), [r, g, b] = rgb(p.x, p.y), l = luz([r, g, b])
        if (l > 40 && l < 175 && g - b >= 12 && r - g > -12 && r - g < 28 && r - b < 90) marca[j * L + i] = 1
      }
    const vistos = new Uint8Array(L * C), achadas: { x: number; y: number; n: number }[] = []
    for (let k = 0; k < L * C; k++) {
      if (!marca[k] || vistos[k]) continue
      const pilha = [k]; vistos[k] = 1
      let n = 0, sx = 0, sy = 0
      while (pilha.length) {
        const q = pilha.pop()!, i = q % L, j = Math.floor(q / L)
        n++; sx += i; sy += j
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const ni = i + di, nj = j + dj
          if (ni < 0 || nj < 0 || ni >= L || nj >= C) continue
          const nk = nj * L + ni
          if (marca[nk] && !vistos[nk]) { vistos[nk] = 1; pilha.push(nk) }
        }
      }
      const p = aqui(sx / n, sy / n)
      // manchas minúsculas são ruído; enormes são fundo ou pelo colorido, não olho
      const fracao = n / (L * C)
      if (n >= 4 && fracao < 0.03) achadas.push({ ...p, n })
    }
    return achadas
  })()
  const doLado = (fx: number) => {
    let melhor: { x: number; y: number } | null = null, nota = 0
    for (const m of manchas) {
      const dx = (m.x - rosto.x) / rosto.w - fx, dy = (m.y - rosto.y) / rosto.h - 0.43
      const n = m.n * Math.exp(-(dx * dx) / 0.02 - (dy * dy) / 0.01)
      if (n > nota) { nota = n; melhor = { x: m.x, y: m.y } }
    }
    return melhor
  }
  const porCor = [doLado(0.3), doLado(0.7)]
  const niveladas = porCor[0] && porCor[1] && Math.abs(porCor[0].y - porCor[1].y) < rosto.h * 0.08 && porCor[1].x - porCor[0].x > rosto.w * 0.25
  const olhos = niveladas ? (porCor as { x: number; y: number }[]) : reserva

  // cor: os pontos mais vivos da íris
  const pontos = olhos.flatMap(o => disco(o.x, o.y, R * 0.3, R)).filter(c => luz(c) > 45)
  const vivos = pontos.sort((a, b) => Math.max(...b) - Math.min(...b) - (Math.max(...a) - Math.min(...a))).slice(0, Math.ceil(pontos.length / 3))
  const [r, g, b] = [0, 1, 2].map(i => media(vivos.map(c => c[i])))
  const iris: CorIris = b > r + 12 && b >= g - 10 ? 'Azul' : g >= r * 0.9 ? 'Verde' : g >= r * 0.68 ? 'Amarelo' : 'Castanho'

  // nariz rosa: só conta se houver mesmo um ponto rosado ali
  const rosados: Ponto[] = []
  for (let y = rosto.y + rosto.h * 0.55; y <= rosto.y + rosto.h * 0.73; y += passo)
    for (let x = rosto.x + rosto.w * 0.38; x <= rosto.x + rosto.w * 0.62; x += passo) {
      const [cr, cg, cb] = rgb(x, y)
      if (cr > 130 && cr - cg > 30 && cr - cb > 22 && cb > cg - 22) rosados.push({ x, y })
    }
  const focinho = rosados.length * passo * passo > rosto.w * rosto.w * 0.002 ? { x: media(rosados.map(p => p.x)), y: media(rosados.map(p => p.y)) } : null
  return { olhos, iris, focinho }
}
