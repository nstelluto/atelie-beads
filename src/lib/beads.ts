import { CORES, distancia, hexParaRgb, lab, type RGB } from './cores'
import type { MoldeFoto } from './foto'
import { diferenca } from './paleta'
import type { Pixels } from './imagem'

/**
 * Lê a foto de uma peça de beads: acha a grade dos furos e devolve a cor de cada bead,
 * medida no anel (o furo e a sombra entre beads ficam de fora). null = não é uma peça de beads.
 */
export interface PecaLida {
  largura: number
  altura: number
  cores: (RGB | null)[]
  /** pedaço da imagem que a grade cobre */
  quadro: { x: number; y: number; w: number; h: number }
}

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const mediana = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]
const VOLTAS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)])

function luzes({ data, width, height }: Pixels) {
  const l = new Float32Array(width * height)
  for (let p = 0; p < l.length; p++) l[p] = 0.299 * data[p * 4] + 0.587 * data[p * 4 + 1] + 0.114 * data[p * 4 + 2]
  return l
}

/** Distâncias (em pixels) em que a imagem se repete: candidatas a tamanho do bead. */
function passos(l: Float32Array, w: number, h: number): number[] {
  // tira a variação lenta (luz, áreas grandes) para sobrar o desenho dos beads
  const soma = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y + 1) * (w + 1) + x + 1
    soma[i] = l[y * w + x] + soma[i - 1] + soma[i - w - 1] - soma[i - w - 2]
  }
  const fino = new Float32Array(w * h), R = 9
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(w, x + R + 1), y1 = Math.min(h, y + R + 1)
    const media = (soma[y1 * (w + 1) + x1] - soma[y0 * (w + 1) + x1] - soma[y1 * (w + 1) + x0] + soma[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0))
    fino[y * w + x] = Math.max(-40, Math.min(40, l[y * w + x] - media))
  }
  let energia = 0
  for (const v of fino) energia += v * v
  energia /= fino.length
  const max = Math.min(64, Math.floor(Math.min(w, h) / 6))
  const r: number[] = []
  for (let d = 4; d <= max + 1; d++) {
    let a = 0, na = 0, b = 0, nb = 0
    for (let y = 0; y < h; y += 2) for (let x = 0; x + d < w; x++) { a += fino[y * w + x] * fino[y * w + x + d]; na++ }
    for (let x = 0; x < w; x += 2) for (let y = 0; y + d < h; y++) { b += fino[y * w + x] * fino[(y + d) * w + x]; nb++ }
    r[d] = (a / na + b / nb) / 2 / (energia || 1)
  }
  const picos: number[] = []
  for (let d = 6; d <= max; d++) if (r[d] > 0.06 && r[d] >= r[d - 1] && r[d] >= r[d + 1]) {
    const curva = r[d - 1] - 2 * r[d] + r[d + 1]
    picos.push(d + (curva < 0 ? (0.5 * (r[d - 1] - r[d + 1])) / curva : 0))
  }
  return picos.sort((a, b) => r[Math.round(b)] - r[Math.round(a)]).slice(0, 3)
}

/** Quanto a grade (passo p, início ox/oy) coincide com anéis: furo diferente de um anel uniforme. */
function encaixe(l: Float32Array, w: number, h: number, px: number, py: number, ox: number, oy: number) {
  const p = (px + py) / 2
  let total = 0
  const em = (x: number, y: number) => l[Math.round(y) * w + Math.round(x)]
  const volta = new Float64Array(8)
  for (let cy = oy; cy < h - p * 0.4; cy += py) {
    if (cy < p * 0.4) continue
    for (let cx = ox; cx < w - p * 0.4; cx += px) {
      if (cx < p * 0.4) continue
      let anel = 0
      for (let k = 0; k < 8; k++) { volta[k] = em(cx + VOLTAS[k][0] * p * 0.33, cy + VOLTAS[k][1] * p * 0.33); anel += volta[k] / 8 }
      let desvio = 0
      for (let k = 0; k < 8; k++) desvio += Math.abs(volta[k] - anel) / 8
      const e = p * 0.07
      const furo = (em(cx, cy) * 2 + em(cx - e, cy) + em(cx + e, cy) + em(cx, cy - e) + em(cx, cy + e)) / 6
      total += Math.max(0, Math.min(90, Math.abs(furo - anel)) - desvio)
    }
  }
  return total
}

function acharGrade(l: Float32Array, w: number, h: number) {
  let melhor = { px: 0, py: 0, ox: 0, oy: 0, nota: 0 }
  const tentar = (px: number, py: number, ox: number, oy: number) => {
    const nota = encaixe(l, w, h, px, py, ox, oy) * area
    if (nota > melhor.nota) melhor = { px, py, ox, oy, nota }
  }
  // entre tamanhos muito diferentes de bead, compensa o número de quadradinhos
  let area = 1
  for (const base of passos(l, w, h))
    for (let k = -4; k <= 4; k++) {
      const p = base * (1 + k * 0.008)
      area = p * p
      for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) tentar(p, p, (i * p) / 10, (j * p) / 10)
    }
  if (!melhor.nota) return null
  // ajuste fino, largura e altura separadas: um erro de décimos de pixel se acumula ao longo da peça,
  // e a foto pode estar um pouco esticada ou em perspectiva
  const volta = (v: number, p: number) => ((v % p) + p) % p
  // no ajuste o tamanho quase não muda: a compensação só puxaria para beads maiores
  area = 1
  melhor.nota = encaixe(l, w, h, melhor.px, melhor.py, melhor.ox, melhor.oy)
  for (const fino of [1, 0.5, 0.25])
    for (const eixo of ['x', 'y'] as const) {
      const c = { ...melhor }
      const p0 = eixo === 'x' ? c.px : c.py, o0 = eixo === 'x' ? c.ox : c.oy
      // mantém o centro da imagem parado enquanto o passo muda
      const g = Math.round(((eixo === 'x' ? w : h) / 2 - o0) / p0)
      for (let k = -8; k <= 8; k++) {
        const p = p0 + k * 0.04 * fino
        for (let i = -4; i <= 4; i++) {
          const o = volta(o0 + g * (p0 - p) + i * 0.4 * fino, p)
          if (eixo === 'x') tentar(p, c.py, o, c.oy)
          else tentar(c.px, p, c.ox, o)
        }
      }
    }
  return melhor
}

export function lerPecaDeBeads(img: Pixels): PecaLida | null {
  const { data, width: w, height: h } = img
  if (w < 40 || h < 40) return null
  const grade = acharGrade(luzes(img), w, h)
  if (!grade) return null
  const { px, py, ox, oy } = grade
  const p = (px + py) / 2

  const cor = (x: number, y: number): RGB => {
    const o = (Math.round(y) * w + Math.round(x)) * 4
    return [data[o], data[o + 1], data[o + 2]]
  }
  const x0 = ox - Math.floor(ox / px) * px, y0 = oy - Math.floor(oy / py) * py
  const cols = Math.floor((w - x0 + px * 0.45) / px) + 1, lins = Math.floor((h - y0 + py * 0.45) / py) + 1
  const lido: ({ cor: RGB; furo: boolean } | null)[] = Array(cols * lins).fill(null)
  const dentro = new Uint8Array(cols * lins)
  for (let j = 0; j < lins; j++)
    for (let i = 0; i < cols; i++) {
      const cx = x0 + i * px, cy = y0 + j * py
      if (cx < p * 0.35 || cy < p * 0.35 || cx > w - 1 - p * 0.35 || cy > h - 1 - p * 0.35) continue
      const anel: RGB[] = [], meio: RGB[] = []
      for (let y = Math.max(0, Math.floor(cy - p / 2)); y <= Math.min(h - 1, Math.ceil(cy + p / 2)); y++)
        for (let x = Math.max(0, Math.floor(cx - p / 2)); x <= Math.min(w - 1, Math.ceil(cx + p / 2)); x++) {
          const r = Math.hypot(x - cx, y - cy)
          if (r <= p * 0.1) meio.push(cor(x, y))
          else if (r >= p * 0.24 && r <= p * 0.42) anel.push(cor(x, y))
        }
      const a = [0, 1, 2].map(k => mediana(anel.map(c => c[k]))) as RGB
      const m = [0, 1, 2].map(k => mediana(meio.map(c => c[k]))) as RGB
      // furo: o meio é diferente do anel, e o anel é bem mais uniforme que essa diferença
      const espalhado = anel.reduce((t, c) => t + dist(c, a), 0) / anel.length
      dentro[j * cols + i] = 1
      lido[j * cols + i] = { cor: a, furo: dist(a, m) > 12 && dist(a, m) > espalhado * 1.4 }
    }

  // fundo: o que não tem furo e se liga à borda (pode ter várias cores: cartão, margem, sombra)
  const vazio = new Uint8Array(cols * lins)
  const fila: number[] = []
  const vizinhos = (k: number) => [k % cols > 0 ? k - 1 : -1, k % cols < cols - 1 ? k + 1 : -1, k - cols, k + cols].filter(v => v >= 0 && v < cols * lins)
  lido.forEach((c, k) => { if (c && !c.furo && vizinhos(k).filter(v => dentro[v]).length < 4) { vazio[k] = 1; fila.push(k) } })
  for (let n = 0; n < fila.length; n++)
    // um salto grande de cor é a beirada de um bead, mesmo sem furo visível
    for (const v of vizinhos(fila[n])) if (lido[v] && !lido[v]!.furo && !vazio[v] && dist(lido[v]!.cor, lido[fila[n]]!.cor) < 90) { vazio[v] = 1; fila.push(v) }
  const fundos = fila.map(k => lido[k]!.cor).filter((_, i) => i % Math.max(1, Math.floor(fila.length / 120)) === 0)
  // um vão cercado pela peça tem a cor do fundo; um bead sem furo visível, não
  const celulas = lido.map((c, k) => (c && !vazio[k] && (c.furo || fundos.every(f => dist(f, c.cor) > 70)) ? c : null))
  // bead claro sem furo visível, no meio da peça: cercado de beads e diferente do fundo
  lido.forEach((c, k) => {
    if (c && !celulas[k] && !vazio[k] && vizinhos(k).filter(v => celulas[v]).length >= 3 && fundos.every(f => dist(f, c.cor) > 14)) celulas[k] = c
  })

  // só a peça: bolinhas soltas (legenda de site, enfeites) ficam de fora
  const grupo = new Int32Array(cols * lins).fill(-1)
  const grupos: number[][] = []
  celulas.forEach((c, k) => {
    if (!c || grupo[k] >= 0) return
    const membros = [k]
    grupo[k] = grupos.length
    for (let n = 0; n < membros.length; n++) {
      const q = membros[n], qx = q % cols, qy = Math.floor(q / cols)
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = qx + dx, y = qy + dy, r = y * cols + x
        if (x >= 0 && y >= 0 && x < cols && y < lins && celulas[r] && grupo[r] < 0) { grupo[r] = grupos.length; membros.push(r) }
      }
    }
    grupos.push(membros)
  })
  const maior = Math.max(0, ...grupos.map(g => g.length))
  const peca = grupos.filter(g => g.length >= maior * 0.2).flat()
  // numa peça de beads quase todos mostram o furo; numa foto comum, não
  // e eles ficam juntos: numa foto comum só aparecem "furos" espalhados
  if (maior < 20 || maior < grupos.flat().length * 0.5 || peca.filter(k => celulas[k]!.furo).length < peca.length * 0.45) return null

  const xs = peca.map(k => k % cols), ys = peca.map(k => Math.floor(k / cols))
  const ix = Math.min(...xs), iy = Math.min(...ys)
  const largura = Math.max(...xs) - ix + 1, altura = Math.max(...ys) - iy + 1
  const cores: (RGB | null)[] = Array(largura * altura).fill(null)
  peca.forEach((k, n) => { cores[(ys[n] - iy) * largura + xs[n] - ix] = celulas[k]!.cor })
  return { largura, altura, cores, quadro: { x: x0 + (ix - 0.5) * px, y: y0 + (iy - 0.5) * py, w: largura * px, h: altura * py } }
}

/** Mesma peça, agora com os códigos de bead: um quadradinho por bead da foto. */
export function moldeDaPeca(peca: PecaLida, permitidas: number[], fundo: number): MoldeFoto {
  const coresLab = CORES.map(c => lab(hexParaRgb(c.hex)))
  const opcoes = permitidas.length ? permitidas : [0]
  // beads da mesma cor saem um pouco diferentes na foto: junta antes de escolher o código
  const grupos: { cor: RGB; n: number; codigo: number }[] = []
  const de = peca.cores.map(c => {
    if (!c) return null
    const l = lab(c)
    let g = grupos.find(g => distancia(l, lab(g.cor)) < 8 ** 2)
    if (!g) grupos.push((g = { cor: c, n: 0, codigo: -1 }))
    else g.cor = g.cor.map((v, i) => (v * g!.n + c[i]) / (g!.n + 1)) as RGB
    g.n++
    return g
  })
  const codigo = (nome: string) => opcoes.find(i => CORES[i].codigo === nome)
  for (const g of grupos) {
    const l = lab(g.cor), neutra = Math.hypot(l[1], l[2]) < 6
    // na foto o branco sai um pouco cinza e o preto, um pouco claro
    const certa = neutra && l[0] >= 85 ? codigo('H2') : neutra && l[0] <= 20 ? codigo('H7') : undefined
    // numa cor viva, o tom (marrom, vinho, vermelho) pesa mais que a claridade
    const tom = (c: number[]) => (Math.atan2(c[2], c[1]) * 180) / Math.PI
    const custo = (i: number) => {
      const b = coresLab[i]
      const giro = Math.abs(((tom(b) - tom(l) + 540) % 360) - 180)
      return diferenca(l, b) + (Math.hypot(l[1], l[2]) > 12 ? Math.max(0, giro - 12) ** 2 : 0)
    }
    g.codigo = certa ?? opcoes.reduce((m, i) => (custo(i) < custo(m) ? i : m), opcoes[0])
  }
  return {
    largura: peca.largura, altura: peca.altura, celulas: de.map(g => (g ? g.codigo : fundo)), lidas: peca.cores,
    contado: true, temGrade: false, quadro: peca.quadro,
  }
}
