import { useCallback, useEffect, useState } from 'react'
import { MUDOU, listar, remover, salvar } from './repositorio'
import type { Tabelas } from './tipos'

export function useTabela<T extends keyof Tabelas>(tabela: T) {
  const [itens, setItens] = useState<Tabelas[T][]>([])
  const [erro, setErro] = useState('')

  const rodar = useCallback(async (acao?: () => Promise<void>) => {
    try {
      await acao?.()
      setItens(await listar(tabela))
      setErro('')
      return true
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Algo deu errado.')
      return false
    }
  }, [tabela])

  useEffect(() => {
    const recarregar = () => void rodar()
    recarregar()
    window.addEventListener(MUDOU, recarregar)
    return () => window.removeEventListener(MUDOU, recarregar)
  }, [rodar])

  return {
    itens,
    erro,
    salvar: (item: Omit<Tabelas[T], 'id'> & { id?: string }) => rodar(() => salvar(tabela, item)),
    remover: (id: string) => rodar(() => remover(tabela, id)),
  }
}
