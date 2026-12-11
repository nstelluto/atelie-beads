import { useEffect, useState } from 'react'

/** useState que lembra o valor neste navegador. */
export function useLocal<T>(chave: string, inicial: T) {
  const [valor, setValor] = useState<T>(() => {
    try { const s = localStorage.getItem(chave); return s ? (JSON.parse(s) as T) : inicial } catch { return inicial }
  })
  useEffect(() => { try { localStorage.setItem(chave, JSON.stringify(valor)) } catch { /* sem armazenamento */ } }, [chave, valor])
  return [valor, setValor] as const
}
