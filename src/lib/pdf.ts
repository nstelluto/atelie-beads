import { CORES, contarCores, rotulo, textoClaro } from './cores'
import type { Molde } from './imagem'
import { dividirPlacas, type Placa } from './placas'
import type { Bead } from './preco'

type Desenhavel = Pick<Molde, 'largura' | 'altura' | 'celulas'>

const PT = 72 / 25.4 // pontos por milímetro
const A4 = [595.28, 841.89]
const n = (v: number) => v.toFixed(3)
const rgb = (hex: string) => [1, 3, 5].map(i => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(' ')
const limpar = (s: string) => s.replace(/[^\x20-\x7e\xa0-\xff]/g, '?').replace(/[\\()]/g, '\\$&')
const texto = (x: number, y: number, tamanho: number, s: string) => `BT /F1 ${n(tamanho)} Tf ${n(x)} ${n(y)} Td (${limpar(s)}) Tj ET`

function pagina(p: Placa, numero: number, quantas: number, passo: number): string {
  const s = passo * PT
  const margem = 15 * PT, topo = A4[1] - 30 * PT
  const x0 = (A4[0] - p.largura * s) / 2
  const out = [
    '0 g',
    texto(margem, A4[1] - 14 * PT, 13, `Placa ${numero} de ${quantas} (linha ${p.linha}, coluna ${p.coluna})`),
    texto(margem, A4[1] - 20 * PT, 9, 'Imprima em 100% (tamanho real), sem "ajustar à página". Confira a régua com uma régua de verdade.'),
  ]
  p.celulas.forEach((c, k) => {
    const x = x0 + (k % p.largura) * s, y = topo - (Math.floor(k / p.largura) + 1) * s
    if (c >= 0) out.push(`${rgb(CORES[c].hex)} rg ${n(x)} ${n(y)} ${n(s)} ${n(s)} re f`)
    out.push(`0.6 G 0.25 w ${n(x)} ${n(y)} ${n(s)} ${n(s)} re S`)
    if (c >= 0) {
      const { codigo } = CORES[c], f = s * 0.38
      out.push(`${textoClaro(c) ? 1 : 0} g`, texto(x + (s - codigo.length * f * 0.6) / 2, y + s / 2 - f * 0.35, f, codigo))
    }
  })
  // régua de 5 cm para conferir a escala da impressora
  const ry = topo - p.altura * s - 12 * PT
  out.push(`0 G 1 w ${n(margem)} ${n(ry)} m ${n(margem + 50 * PT)} ${n(ry)} l S`)
  for (let i = 0; i <= 5; i++) out.push(`${n(margem + i * 10 * PT)} ${n(ry - 4)} m ${n(margem + i * 10 * PT)} ${n(ry + 4)} l S`)
  out.push('0 g', texto(margem + 50 * PT + 8, ry - 3, 9, '5 cm'))
  contarCores(p.celulas).forEach(([c, qtd], i) => {
    const x = margem + (i % 3) * 60 * PT, y = ry - 10 * PT - Math.floor(i / 3) * 11
    if (y > 20) out.push(`${rgb(CORES[c].hex)} rg ${n(x)} ${n(y)} 8 8 re f`, '0 g', texto(x + 12, y + 1, 8, `${rotulo(c)}: ${qtd}`))
  })
  return out.join('\n')
}

/** PDF A4, uma placa por página. `passo` = distância entre os pinos, em mm. */
export function gerarPDF(m: Desenhavel, bead: Bead, passo: number): Uint8Array<ArrayBuffer> {
  const placas = dividirPlacas(m.largura, m.altura, m.celulas, bead)
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${placas.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${placas.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  placas.forEach((p, i) => {
    const conteudo = pagina(p, i + 1, placas.length, passo)
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.join(' ')}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
      `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    )
  })
  let doc = '%PDF-1.4\n'
  const posicoes = objetos.map((o, i) => {
    const pos = doc.length
    doc += `${i + 1} 0 obj\n${o}\nendobj\n`
    return pos
  })
  const xref = doc.length
  doc += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${posicoes.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`
  doc += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return Uint8Array.from(doc, c => c.charCodeAt(0))
}
