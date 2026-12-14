import { MISSOES, useJogo } from '../jogo'

/** Passo a passo com corações: mostra o que fazer agora e o que já foi feito. */
export default function Missao() {
  const { feitas } = useJogo()
  const proxima = MISSOES.find(m => !feitas.includes(m.id))
  return (
    <section className="card missao" id="missao" aria-label="Missão">
      <div className="missao-topo">
        <div>
          <h2>Missão: monte a sua primeira peça</h2>
          <p className="mut">{feitas.length} de {MISSOES.length} passos feitos</p>
        </div>
        <div className="coracoes" aria-hidden>{MISSOES.map(m => <i key={m.id} className={feitas.includes(m.id) ? 'on' : ''} />)}</div>
      </div>
      {proxima
        ? <p className="proximo"><b>Próximo passo</b><span>{proxima.titulo}. {proxima.dica}</span></p>
        : <p className="proximo ok"><b>Missão completa!</b><span>Mostre o seu pixel para a Toca Pixel.</span></p>}
      <details>
        <summary>Ver todos os passos</summary>
        <ol className="passos">
          {MISSOES.map(m => (
            <li key={m.id} className={feitas.includes(m.id) ? 'feito' : ''}>
              <b aria-hidden>{feitas.includes(m.id) ? '✓' : '·'}</b>
              <span><strong>{m.titulo}</strong><br /><small>{m.dica}</small></span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}
