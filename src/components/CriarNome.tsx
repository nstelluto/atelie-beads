import { ganhar } from '../jogo'
import { useRef, useState } from 'react'
import type { Peca } from '../dados/tipos'
import { CORES, distancia, hexParaRgb, lab } from '../lib/cores'
import { moldeDoNome } from '../lib/nome'

const perto = (hex: string) => {
  const alvo = lab(hexParaRgb(hex))
  return CORES.reduce((m, c, i) => (distancia(alvo, lab(hexParaRgb(c.hex))) < distancia(alvo, lab(hexParaRgb(CORES[m].hex))) ? i : m), 0)
}
const PALETAS: Record<string, string[]> = {
  Colorido: ['#9B5DE5', '#F15BB5', '#FFD60A', '#38B000', '#00A6ED'],
  Rosa: ['#F15BB5', '#FF9ECF'],
  Azul: ['#0077D9', '#5BC8F5'],
  Vermelho: ['#E01E26'],
  Branco: ['#FFFFFF'],
}

/** Plaquinha com nome: gera o molde e abre na calculadora (cores, preço, montagem e PDF). */
export default function CriarNome({ abrir }: { abrir: (p: Peca) => void }) {
  const [texto, setTexto] = useState('')
  const [paleta, setPaleta] = useState('Colorido')
  const [escala, setEscala] = useState(1)
  const caixa = useRef<HTMLDetailsElement>(null)
  const molde = moldeDoNome(texto, { cores: PALETAS[paleta].map(perto), contorno: perto('#000000'), escala })

  return (
    <details className="card" ref={caixa}>
      <summary>Criar um nome personalizado</summary>
      <div className="pilha">
        <label>Nome<input value={texto} maxLength={24} placeholder="Larissa" onChange={e => setTexto(e.target.value)} /></label>
        <div className="linha">
          {Object.keys(PALETAS).map(p => <button key={p} aria-pressed={paleta === p} onClick={() => setPaleta(p)}>{p}</button>)}
        </div>
        <div className="linha">
          <button aria-pressed={escala === 1} onClick={() => setEscala(1)}>Letras finas</button>
          <button aria-pressed={escala === 2} onClick={() => setEscala(2)}>Letras grossas</button>
          <button onClick={() => setTexto(t => t + '♥')}>Adicionar ♥</button>
        </div>
        {molde && (
          <>
            <svg viewBox={`0 0 ${molde.largura} ${molde.altura}`} role="img" aria-label={`Prévia do nome ${texto}`} style={{ width: '100%', maxHeight: 200 }}>
              {molde.celulas.map((v, k) => v >= 0 && <circle key={k} cx={(k % molde.largura) + 0.5} cy={Math.floor(k / molde.largura) + 0.5} r={0.36} fill="none" stroke={CORES[v].hex} strokeWidth={0.28} />)}
            </svg>
            <p className="mut">{molde.largura} × {molde.altura} beads · {numero(molde.largura * 0.5)} × {numero(molde.altura * 0.5)} cm no Midi 5 mm · {numero(molde.largura * 0.26)} × {numero(molde.altura * 0.26)} cm no Mini 2,6 mm</p>
            <button className="pri" onClick={() => {
              ganhar('nome')
              if (caixa.current) caixa.current.open = false
              abrir({ id: '', nome: texto.trim(), bead: '5', largura: molde.largura, altura: molde.altura, celulas: molde.celulas, total: molde.celulas.filter(v => v >= 0).length, preco: 0 })
            }}>Ver cores, preço e montagem</button>
          </>
        )}
      </div>
    </details>
  )
}

const numero = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
