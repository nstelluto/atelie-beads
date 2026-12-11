import { useEffect, useState } from 'react'

/** Campo numérico que só avisa o novo valor ao sair ou apertar Enter. */
export default function Campo({ rotulo, valor, aoMudar, passo = 1 }: { rotulo: string; valor: number; aoMudar: (v: number) => void; passo?: number }) {
  const [texto, setTexto] = useState(String(valor))
  useEffect(() => setTexto(String(valor)), [valor])
  const confirmar = () => {
    const n = Number(texto)
    if (texto !== '' && Number.isFinite(n) && n >= 0 && n !== valor) aoMudar(n)
    else setTexto(String(valor))
  }
  return (
    <label>
      {rotulo}
      <input type="number" min={0} step={passo} value={texto} onChange={e => setTexto(e.target.value)} onBlur={confirmar}
        onKeyDown={e => e.key === 'Enter' && confirmar()} />
    </label>
  )
}
