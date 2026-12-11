import { useState, type FormEvent } from 'react'
import Campo from '../components/Campo'
import { useTabela } from '../dados/useTabela'
import { CORES, rotulo } from '../lib/cores'
import type { Bead } from '../lib/preco'

export default function Estoque() {
  const { itens, erro, salvar, remover } = useTabela('estoque')
  const [codigo, setCodigo] = useState(CORES[0].codigo)
  const [bead, setBead] = useState<Bead>('5')
  const [quantidade, setQuantidade] = useState(1000)

  function adicionar(e: FormEvent) {
    e.preventDefault()
    const atual = itens.find(i => i.codigo === codigo && i.bead === bead)
    void salvar(atual ? { ...atual, quantidade: atual.quantidade + quantidade } : { codigo, bead, quantidade })
  }

  return (
    <section className="card">
      <h2>Estoque de beads</h2>
      <form className="linha" onSubmit={adicionar}>
        <label>Cor<select value={codigo} onChange={e => setCodigo(e.target.value)}>{CORES.map((c, i) => <option key={c.codigo} value={c.codigo}>{rotulo(i)}</option>)}</select></label>
        <label>Bead<select value={bead} onChange={e => setBead(e.target.value as Bead)}><option value="5">5 mm</option><option value="2.6">2,6 mm</option></select></label>
        <Campo rotulo="Quantidade" valor={quantidade} aoMudar={v => setQuantidade(Math.round(v))} />
        <button className="pri">Adicionar</button>
      </form>
      {erro && <p className="falta">{erro}</p>}
      {!itens.length && <p className="mut">Estoque vazio. Adicione suas cores para a calculadora avisar o que falta.</p>}
      <div className="rolagem">
        <table>
          <tbody>
            {itens.map(i => {
              const c = CORES.find(x => x.codigo === i.codigo)
              return (
                <tr key={i.id}>
                  <td><i className="bead" style={{ borderColor: c?.hex }} /><b>{i.codigo}</b> {c?.nome}</td>
                  <td>{i.bead.replace('.', ',')} mm</td>
                  <td><Campo rotulo="Quantidade" valor={i.quantidade} aoMudar={v => void salvar({ ...i, quantidade: Math.round(v) })} /></td>
                  <td><button onClick={() => void remover(i.id)}>Remover</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
