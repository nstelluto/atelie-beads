import { MISSOES, tituloDe, nivelDe, useJogo } from '../jogo'

/** Passo a passo com corações: mostra o que fazer agora e o que já foi feito. */
export default function Missao() {
  const { feitas, xp } = useJogo()
  const proxima = MISSOES.find(m => !feitas.includes(m.id))
  return (
    <section className="card missao" id="missao" aria-label="Missão">
      <div className="missao-topo">
        <div>
          <h2>Missão: monte a sua primeira peça</h2>
          <p className="mut">{feitas.length} de {MISSOES.length} passos feitos · {xp} XP</p>
        </div>
        <div className="coracoes" aria-hidden>{MISSOES.map(m => <i key={m.id} className={feitas.includes(m.id) ? 'on' : ''} />)}</div>
      </div>
      {proxima
        ? <p className="proximo"><b>Próximo passo · +{proxima.xp} XP</b><span>{proxima.titulo}. {proxima.dica}</span></p>
        : <p className="proximo ok"><b>Missão completa!</b><span>Você é {tituloDe(nivelDe(xp))}. Mostre o seu pixel para a Toca Pixel.</span></p>}
      <details>
        <summary>Ver todos os passos</summary>
        <ol className="passos">
          {MISSOES.map(m => (
            <li key={m.id} className={feitas.includes(m.id) ? 'feito' : ''}>
              <b aria-hidden>{feitas.includes(m.id) ? '✓' : '·'}</b>
              <span><strong>{m.titulo}</strong> <small>+{m.xp} XP</small><br /><small>{m.dica}</small></span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}
