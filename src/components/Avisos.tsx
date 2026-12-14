import { useEffect, useState } from 'react'
import { jogo, tituloDe, type Ganho } from '../jogo'

/** Avisos de “+XP” no canto e o letreiro de nível novo. */
export default function Avisos() {
  const [avisos, setAvisos] = useState<(Ganho & { n: number })[]>([])
  const [nivel, setNivel] = useState<number | null>(null)

  useEffect(() => {
    let n = 0
    return jogo.aoGanhar(g => {
      const id = ++n
      setAvisos(a => [...a.slice(-2), { ...g, n: id }])
      setTimeout(() => setAvisos(a => a.filter(x => x.n !== id)), 4000)
      if (g.subiu) { setNivel(g.nivel); setTimeout(() => setNivel(null), 2200) }
    })
  }, [])

  return (
    <>
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map(a => (
          <div key={a.n} className="aviso"><i aria-hidden /><div><b>+{a.xp} XP</b><span>{a.missao.titulo}</span></div></div>
        ))}
      </div>
      {nivel && <div className="nivel-novo" role="status"><b>NÍVEL {nivel}!</b><span>{tituloDe(nivel)}</span></div>}
    </>
  )
}
