import { useEffect, useState } from 'react'
import { jogo, type Ganho } from '../jogo'

/** Aviso rápido no canto quando um passo da missão é cumprido. */
export default function Avisos() {
  const [avisos, setAvisos] = useState<(Ganho & { n: number })[]>([])

  useEffect(() => {
    let n = 0
    return jogo.aoGanhar(g => {
      const id = ++n
      setAvisos(a => [...a.slice(-2), { ...g, n: id }])
      setTimeout(() => setAvisos(a => a.filter(x => x.n !== id)), 4000)
    })
  }, [])

  return (
    <div className="avisos" role="status" aria-live="polite">
      {avisos.map(a => (
        <div key={a.n} className="aviso"><i aria-hidden /><div><b>Passo feito!</b><span>{a.missao.titulo}</span></div></div>
      ))}
    </div>
  )
}
