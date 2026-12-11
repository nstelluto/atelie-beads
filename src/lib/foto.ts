import { escolherCores, MUITO_DIFERENTE } from './paleta'
import { CORES, distancia, hexParaRgb, lab, type RGB } from './cores'
import { desenharCartum } from './cartum'
import { caixa, removerFundo, type Molde, type Pixels } from './imagem'

export interface OpcoesFoto {
  largura: number
  maxCores: number
  permitidas: number[]
  /** de -50 a 50 */
  brilho: number
  contraste: number
  /** de 0 a 100: realça olhos, contornos e detalhes */
  nitidez: number
  /** mistura beads de cores diferentes para imitar degradês */
  suavizar: boolean
  removerFundo: boolean
  tolerancia: number
  /** fiel: mantém os tons da foto. desenho: cores chapadas, sem beads soltos */
  estilo: 'fiel' | 'desenho'
  contorno: boolean
  /** cor para preencher o espaço vazio, ou -1 */
  fundo: number
}

export interface MoldeFoto extends Molde {
  /** pedaço da imagem (em pixels) que a grade cobre */
  quadro: { x: number; y: number; w: number; h: number }
}

const linear = Float64Array.from({ length: 256 }, (_, v) => (v / 255 > 0.04045 ? ((v / 255 + 0.055) / 1.055) ** 2.4 : v / 255 / 12.92))
const srgb = (v: number) => 255 * (v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : 12.92 * v)
const limite = (v: number) => Math.min(255, Math.max(0, v))

const coresRgb = CORES.map(c => hexParaRgb(c.hex))
const coresLab = coresRgb.map(lab)

/** Cor média de cada quadradinho, somando a luz de verdade (não os números do arquivo). */
function amostrar(img: Pixels, pedida: number, lado: number) {
  const { data: d, width: w } = img
  const c = caixa(img)
  // sem largura pedida (0), o lado maior fica com `lado` beads
  const automatica = c.w >= c.h ? lado : (lado * c.w) / c.h
  let largura = Math.min(200, Math.max(3, Math.round(pedida > 0 ? pedida : automatica)))
  let altura = pedida <= 0 && c.h > c.w ? lado : Math.max(1, Math.round((largura * c.h) / c.w))
  if (altura > 200) { altura = 200; largura = Math.max(1, Math.round((altura * c.w) / c.h)) }
  const lidas: (RGB | null)[] = []
  for (let j = 0; j < altura; j++)
    for (let i = 0; i < largura; i++) {
      const xa = c.x + Math.floor((i * c.w) / largura), xb = Math.max(xa + 1, c.x + Math.floor(((i + 1) * c.w) / largura))
      const ya = c.y + Math.floor((j * c.h) / altura), yb = Math.max(ya + 1, c.y + Math.floor(((j + 1) * c.h) / altura))
      let n = 0, total = 0, r = 0, g = 0, b = 0
      for (let y = ya; y < yb; y++)
        for (let x = xa; x < xb; x++) {
          total++
          const o = (y * w + x) * 4
          if (d[o + 3] <= 127) continue
          n++
          r += linear[d[o]]; g += linear[d[o + 1]]; b += linear[d[o + 2]]
        }
      lidas.push(n < total * 0.45 ? null : [srgb(r / n), srgb(g / n), srgb(b / n)])
    }
  return { largura, altura, lidas, caixa: c }
}

/** Bead sozinho no meio de outra cor vira a cor em volta, a menos que seja muito diferente. */
export function limparSoltos(celulas: number[], largura: number, protegidas = new Set<number>()): number[] {
  return celulas.map((v, k) => {
    if (v < 0 || protegidas.has(k)) return v
    const x = k % largura, y = Math.floor(k / largura)
    const conta = new Map<number, number>()
    let iguais = 0
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, q = (y + dy) * largura + nx
        if ((!dx && !dy) || nx < 0 || nx >= largura || q < 0 || q >= celulas.length) continue
        const u = celulas[q]
        if (u === v) iguais++
        else if (u >= 0) conta.set(u, (conta.get(u) ?? 0) + 1)
      }
    if (iguais > 1) return v
    let outra = v, vezes = 3
    conta.forEach((n, u) => { if (n > vezes) { outra = u; vezes = n } })
    return distancia(coresLab[v], coresLab[outra]) < MUITO_DIFERENTE ? outra : v
  })
}

/** Pinta os vazios que encostam (em cima, embaixo ou dos lados) na peça. */
export function contornar(celulas: number[], largura: number, cor: number): number[] {
  return celulas.map((v, k) => {
    if (v >= 0) return v
    const x = k % largura
    const encosta = (x > 0 && celulas[k - 1] >= 0) || (x < largura - 1 && celulas[k + 1] >= 0) || (celulas[k - largura] ?? -1) >= 0 || (celulas[k + largura] ?? -1) >= 0
    return encosta ? cor : -1
  })
}

/** Brilho, contraste e um pouco mais de cor, direto nos pixels. */
function tom({ data, width, height }: Pixels, op: OpcoesFoto): Pixels {
  const d = new Uint8ClampedArray(data), fator = 1 + op.contraste / 100
  for (let o = 0; o < d.length; o += 4) {
    const cinza = (data[o] + data[o + 1] + data[o + 2]) / 3
    for (let i = 0; i < 3; i++) d[o + i] = (data[o + i] + 0.15 * (data[o + i] - cinza) - 128) * fator + 128 + op.brilho * 1.6
  }
  return { data: d, width, height }
}

function ajustar(lidas: (RGB | null)[], largura: number, op: OpcoesFoto): (RGB | null)[] {
  const fator = 1 + op.contraste / 100
  const tom = lidas.map(p => p && (p.map(v => limite((v - 128) * fator + 128 + op.brilho * 1.6)) as RGB))
  if (!op.nitidez) return tom
  // máscara de nitidez: afasta cada bead da média dos vizinhos
  return tom.map((p, k) => {
    if (!p) return null
    const x = k % largura
    const vizinhos = [x > 0 ? tom[k - 1] : null, x < largura - 1 ? tom[k + 1] : null, tom[k - largura], tom[k + largura]].filter((v): v is RGB => !!v)
    if (!vizinhos.length) return p
    return p.map((v, i) => limite(v + (op.nitidez / 100) * (v - vizinhos.reduce((s, q) => s + q[i], 0) / vizinhos.length))) as RGB
  })
}

function pintar(lidas: (RGB | null)[], largura: number, paleta: number[], suavizar: boolean): number[] {
  const cache = new Map<number, number>()
  const perto = (p: RGB) => {
    const chave = (Math.round(p[0]) << 16) | (Math.round(p[1]) << 8) | Math.round(p[2])
    let v = cache.get(chave)
    if (v === undefined) {
      const l = lab(p)
      v = paleta.reduce((m, i) => (distancia(l, coresLab[i]) < distancia(l, coresLab[m]) ? i : m), paleta[0])
      cache.set(chave, v)
    }
    return v
  }
  if (!suavizar) return lidas.map(p => (p ? perto(p) : -1))

  // Floyd–Steinberg: o que sobrou de um bead é compensado nos vizinhos
  const resto = lidas.map(p => (p ? [...p] : null))
  const saida = Array<number>(lidas.length).fill(-1)
  const altura = lidas.length / largura
  for (let y = 0; y < altura; y++) {
    const volta = y % 2 === 1
    for (let n = 0; n < largura; n++) {
      const x = volta ? largura - 1 - n : n
      const p = resto[y * largura + x]
      if (!p) continue
      const pedido = p.map(limite) as RGB
      const v = perto(pedido)
      saida[y * largura + x] = v
      const sobra = pedido.map((c, i) => (c - coresRgb[v][i]) * 0.8)
      const passo = volta ? -1 : 1
      for (const [dx, dy, peso] of [[passo, 0, 7], [-passo, 1, 3], [0, 1, 5], [passo, 1, 1]]) {
        const nx = x + dx, ny = y + dy
        const q = nx >= 0 && nx < largura && ny < altura ? resto[ny * largura + nx] : null
        if (q) for (let i = 0; i < 3; i++) q[i] += (sobra[i] * peso) / 16
      }
    }
  }
  return saida
}

export function fotoParaMolde(original: Pixels, op: OpcoesFoto): MoldeFoto {
  const img = op.removerFundo ? removerFundo(original, op.tolerancia) : original
  // só há o que contornar se alguma parte ficou transparente
  const recortado = img.data.some((v, i) => i % 4 === 3 && v <= 127)
  const margem = op.contorno && recortado ? 1 : 0
  const a = amostrar(img, op.largura > 0 ? op.largura - 2 * margem : 0, 58 - 2 * margem)
  const desenho = op.estilo === 'desenho'
  const permitidas = op.permitidas.length ? op.permitidas : [0]
  let alvo: (RGB | null)[]
  let celulas: number[]
  if (desenho) {
    // brilho, contraste e realce são aplicados na própria foto antes de virar desenho
    const c = desenharCartum(tom(img, op), a.caixa, a.largura, a.altura, permitidas, Math.max(2, op.maxCores))
    celulas = limparSoltos(limparSoltos(c.celulas, a.largura, c.protegidas), a.largura, c.protegidas)
    alvo = c.lidas
  } else {
    alvo = ajustar(a.lidas, a.largura, op)
    celulas = pintar(alvo, a.largura, escolherCores(alvo, permitidas, Math.max(2, op.maxCores)), op.suavizar)
  }

  // abre a margem para o contorno caber
  const largura = a.largura + 2 * margem, altura = a.altura + 2 * margem
  const comMargem = <T,>(v: T[], vazio: T) => Array.from({ length: largura * altura }, (_, k) => {
    const x = (k % largura) - margem, y = Math.floor(k / largura) - margem
    return x < 0 || y < 0 || x >= a.largura || y >= a.altura ? vazio : v[y * a.largura + x]
  })
  celulas = comMargem(celulas, -1)
  if (margem) {
    const escura = permitidas.reduce((m, i) => (coresLab[i][0] < coresLab[m][0] ? i : m), permitidas[0])
    celulas = contornar(celulas, largura, escura)
  }
  if (op.fundo >= 0) celulas = celulas.map(v => (v < 0 ? op.fundo : v))

  const px = a.caixa.w / a.largura, py = a.caixa.h / a.altura
  const quadro = { x: a.caixa.x - margem * px, y: a.caixa.y - margem * py, w: largura * px, h: altura * py }
  return { largura, altura, celulas, lidas: comMargem(alvo, null), contado: false, temGrade: false, quadro }
}
