import type { Placa } from '../lib/placas'
import { contarCores, CORES } from '../lib/cores'
import Miniatura from './Miniatura'

export default function Placas({ placas, montar }: { placas: Placa[]; montar: (n: number) => void }) {
  return (
    <section className="card">
      <h2>Divisão por placas</h2>
      <p className="mut">Esta peça usa {placas.length} placas. Toque numa delas para montar.</p>
      <div className="grade">
        {placas.map((p, i) => (
          <article key={i}>
            <Miniatura largura={p.largura} altura={p.altura} celulas={p.celulas} />
            <b>Placa {i + 1}</b>
            <span className="mut">linha {p.linha}, coluna {p.coluna} · {p.total} beads</span>
            <span className="mut">{contarCores(p.celulas).map(([c, n]) => `${CORES[c].codigo}: ${n}`).join(' · ')}</span>
            <button onClick={() => montar(i)}>Montar esta placa</button>
          </article>
        ))}
      </div>
    </section>
  )
}
