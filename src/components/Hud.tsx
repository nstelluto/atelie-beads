import { progressoNivel, tituloDe, useJogo } from '../jogo'

/** Nível e barra de XP no topo, como num jogo. */
export default function Hud() {
  const { xp } = useJogo()
  const p = progressoNivel(xp)
  return (
    <div className="hud" title={`Faltam ${p.falta} XP para o nível ${p.nivel + 1}`}>
      <span className="nivel"><b>Nível {p.nivel}</b><small>{tituloDe(p.nivel)}</small></span>
      <div className="xp" role="progressbar" aria-label="Experiência" aria-valuenow={p.noNivel} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${p.pct}%` }} />
      </div>
      <span className="xp-num">{p.noNivel}/100 XP</span>
    </div>
  )
}
