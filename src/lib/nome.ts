/** Escreve um nome em beads: letras coloridas com contorno, como as plaquinhas personalizadas. */

// cada letra tem 7 linhas; "x" é bead
const LETRAS: Record<string, string> = {
  A: '.xxx.|x...x|x...x|xxxxx|x...x|x...x|x...x', B: 'xxxx.|x...x|x...x|xxxx.|x...x|x...x|xxxx.',
  C: '.xxxx|x....|x....|x....|x....|x....|.xxxx', D: 'xxxx.|x...x|x...x|x...x|x...x|x...x|xxxx.',
  E: 'xxxxx|x....|x....|xxxx.|x....|x....|xxxxx', F: 'xxxxx|x....|x....|xxxx.|x....|x....|x....',
  G: '.xxxx|x....|x....|x.xxx|x...x|x...x|.xxxx', H: 'x...x|x...x|x...x|xxxxx|x...x|x...x|x...x',
  I: 'xxx|.x.|.x.|.x.|.x.|.x.|xxx', J: '..xxx|...x.|...x.|...x.|...x.|x..x.|.xx..',
  K: 'x...x|x..x.|x.x..|xx...|x.x..|x..x.|x...x', L: 'x....|x....|x....|x....|x....|x....|xxxxx',
  M: 'x...x|xx.xx|x.x.x|x.x.x|x...x|x...x|x...x', N: 'x...x|xx..x|xx..x|x.x.x|x..xx|x..xx|x...x',
  O: '.xxx.|x...x|x...x|x...x|x...x|x...x|.xxx.', P: 'xxxx.|x...x|x...x|xxxx.|x....|x....|x....',
  Q: '.xxx.|x...x|x...x|x...x|x.x.x|x..x.|.xx.x', R: 'xxxx.|x...x|x...x|xxxx.|x.x..|x..x.|x...x',
  S: '.xxxx|x....|x....|.xxx.|....x|....x|xxxx.', T: 'xxxxx|..x..|..x..|..x..|..x..|..x..|..x..',
  U: 'x...x|x...x|x...x|x...x|x...x|x...x|.xxx.', V: 'x...x|x...x|x...x|x...x|x...x|.x.x.|..x..',
  W: 'x...x|x...x|x...x|x.x.x|x.x.x|xx.xx|x...x', X: 'x...x|x...x|.x.x.|..x..|.x.x.|x...x|x...x',
  Y: 'x...x|x...x|.x.x.|..x..|..x..|..x..|..x..', Z: 'xxxxx|....x|...x.|..x..|.x...|x....|xxxxx',
  0: '.xxx.|x...x|x..xx|x.x.x|xx..x|x...x|.xxx.', 1: '.x.|xx.|.x.|.x.|.x.|.x.|xxx',
  2: '.xxx.|x...x|....x|...x.|..x..|.x...|xxxxx', 3: 'xxxx.|....x|....x|.xxx.|....x|....x|xxxx.',
  4: '...x.|..xx.|.x.x.|x..x.|xxxxx|...x.|...x.', 5: 'xxxxx|x....|xxxx.|....x|....x|x...x|.xxx.',
  6: '.xxx.|x....|x....|xxxx.|x...x|x...x|.xxx.', 7: 'xxxxx|....x|...x.|..x..|.x...|.x...|.x...',
  8: '.xxx.|x...x|x...x|.xxx.|x...x|x...x|.xxx.', 9: '.xxx.|x...x|x...x|.xxxx|....x|....x|.xxx.',
  '♥': '.......|.xx.xx.|xxxxxxx|xxxxxxx|.xxxxx.|..xxx..|...x...', '!': 'x|x|x|x|x|.|x',
}
// marcas que vão acima da letra (2 linhas), pelo código do acento
const ACENTOS: Record<string, string[]> = {
  '́': ['...x.', '..x..'], '̀': ['.x...', '..x..'], '̂': ['..x..', '.x.x.'], '̃': ['.xx.x', 'x.xx.'],
}
const CEDILHA = ['..x..', '.xx..']

export interface OpcoesNome { cores: number[]; contorno: number; escala: number }

export function moldeDoNome(texto: string, { cores, contorno, escala }: OpcoesNome) {
  const letras: { pontos: string[] | null }[] = []
  for (const bruto of texto.trim().toUpperCase().normalize('NFD').match(/.\p{M}*/gu) ?? []) {
    const base = LETRAS[bruto[0]]
    if (bruto[0] === ' ') letras.push({ pontos: null })
    if (!base) continue
    const linhas = base.split('|')
    const w = linhas[0].length
    const ajusta = (marca: string[]) => marca.map(l => (w === 5 ? l : l.slice(1, 1 + w)))
    const marca = [...bruto].map(c => ACENTOS[c]).find(Boolean)
    const vazio = '.'.repeat(w)
    letras.push({ pontos: [...(marca ? ajusta(marca) : [vazio, vazio]), ...linhas, ...(bruto.includes('̧') ? ajusta(CEDILHA) : [vazio, vazio])] })
  }
  if (!letras.some(l => l.pontos)) return null

  // monta lado a lado, com 1 bead de vão entre letras e 3 entre palavras
  const pintados: [number, number, number][] = []
  let x = 0, n = 0
  for (const { pontos } of letras) {
    if (!pontos) { x += 3 * escala; continue }
    const cor = cores[n++ % cores.length]
    pontos.forEach((linha, y) => [...linha].forEach((p, i) => {
      if (p !== 'x') return
      for (let dy = 0; dy < escala; dy++) for (let dx = 0; dx < escala; dx++) pintados.push([x + i * escala + dx, y * escala + dy, cor])
    }))
    x += pontos[0].length * escala + 1
  }

  // recorta no que foi pintado e deixa 1 bead de margem para o contorno
  const xs = pintados.map(p => p[0]), ys = pintados.map(p => p[1])
  const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1
  const largura = Math.max(...xs) - x0 + 2, altura = Math.max(...ys) - y0 + 2
  const celulas: number[] = Array(largura * altura).fill(-1)
  for (const [px, py, cor] of pintados) celulas[(py - y0) * largura + px - x0] = cor
  for (const [px, py] of pintados)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const k = (py - y0 + dy) * largura + px - x0 + dx
      if (celulas[k] === -1) celulas[k] = contorno
    }
  return { largura, altura, celulas }
}
