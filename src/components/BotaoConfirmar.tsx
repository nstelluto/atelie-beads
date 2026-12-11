import { useEffect, useState } from 'react'

/** Pede um segundo toque antes de apagar. */
export default function BotaoConfirmar({ texto, aoConfirmar }: { texto: string; aoConfirmar: () => void }) {
  const [armado, setArmado] = useState(false)
  useEffect(() => {
    if (!armado) return
    const t = setTimeout(() => setArmado(false), 4000)
    return () => clearTimeout(t)
  }, [armado])
  return (
    <button className={armado ? 'perigo' : ''} onClick={() => { if (armado) aoConfirmar(); setArmado(!armado) }}>
      {armado ? 'Toque de novo para apagar' : texto}
    </button>
  )
}
