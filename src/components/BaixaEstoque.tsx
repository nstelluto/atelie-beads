import { useState } from 'react'
import { salvar } from '../dados/repositorio'
import { useTabela } from '../dados/useTabela'
import { darBaixa } from '../lib/estoque'
import type { Bead } from '../lib/preco'

/** Desconta do estoque os beads de uma peça pronta (pede um segundo toque). */
export default function BaixaEstoque({ celulas, bead }: { celulas: number[]; bead: Bead }) {
  const { itens } = useTabela('estoque')
  const [confirmar, setConfirmar] = useState(false)
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function baixar() {
    if (!confirmar) { setConfirmar(true); setAviso(''); return }
    setConfirmar(false)
    setOcupado(true)
    try {
      const { atualizados, faltas } = darBaixa(itens, celulas, bead, 1)
      for (const item of atualizados) await salvar('estoque', item)
      const sem = faltas.length ? ` O estoque não cobria: ${faltas.map(f => `${f.codigo} (${f.quantidade})`).join(', ')}.` : ''
      setAviso(atualizados.length ? `Estoque atualizado.${sem}` : 'Nenhuma cor desta peça está no seu estoque.')
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não consegui atualizar o estoque.')
    } finally { setOcupado(false) }
  }

  return (
    <div className="linha">
      <button disabled={ocupado} onClick={() => void baixar()}>{confirmar ? 'Toque de novo para descontar' : 'Dar baixa no estoque'}</button>
      <span className="mut" role="status">{aviso}</span>
    </div>
  )
}
