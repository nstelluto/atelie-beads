import { useState } from 'react'
import { useTabela } from '../dados/useTabela'
import { CORES, contarCores, rotulo, type RGB } from '../lib/cores'
import { comSobra, type Bead, type Custos } from '../lib/preco'

interface Props {
  celulas: number[]
  lidas: (RGB | null)[]
  bead: Bead
  pecas: number
  custos: Custos
  destaque: number
  aoDestacar: (cor: number) => void
  aoTrocar: (de: number, para: number) => void
  temEstoque: boolean
}

function mediaLida(cor: number, celulas: number[], lidas: (RGB | null)[]) {
  const soma = [0, 0, 0]
  let n = 0
  celulas.forEach((v, k) => {
    const l = lidas[k]
    if (v === cor && l) { n++; soma[0] += l[0]; soma[1] += l[1]; soma[2] += l[2] }
  })
  return n ? `rgb(${soma.map(v => Math.round(v / n)).join()})` : null
}

export default function ListaCores(p: Props) {
  return p.temEstoque ? <ComEstoque {...p} /> : <Tabela {...p} saldo={null} />
}

function ComEstoque(p: Props) {
  const { itens } = useTabela('estoque')
  return <Tabela {...p} saldo={new Map(itens.filter(i => i.bead === p.bead).map(i => [i.codigo, i.quantidade]))} />
}

function Tabela({ celulas, lidas, bead, pecas, custos, destaque, aoDestacar, aoTrocar, saldo }: Props & { saldo: Map<string, number> | null }) {
  const [aviso, setAviso] = useState('')
  const lista = contarCores(celulas)
  const total = lista.reduce((a, b) => a + b[1], 0)

  const texto = [`Hama ${bead.replace('.', ',')} mm, ${pecas} peça(s)`, ...lista.map(([i, n]) => `${rotulo(i)}: ${comSobra(n, pecas, custos.sobra)} beads`)].join('\n')
  const copiar = () => navigator.clipboard.writeText(texto).then(() => setAviso('Lista copiada.'), () => setAviso('Não consegui copiar.'))

  return (
    <section className="card">
      <h2 className="h2-num"><b className="num">3</b>Cores e lista de compras</h2>
      <p className="mut">Toque numa cor para destacar. Se uma saiu errada, escolha outra em “Trocar por”.</p>
      <div className="rolagem">
        <table className="cores">
          <thead><tr><th>Cor</th><th>Na imagem</th><th>Trocar por</th><th>Por peça</th><th>%</th><th>Separar</th><th>Pacotes</th>{saldo && <th>Estoque</th>}</tr></thead>
          <tbody>
            {lista.map(([i, n]) => {
              const precisa = comSobra(n, pecas, custos.sobra)
              const tom = mediaLida(i, celulas, lidas)
              const falta = precisa - (saldo?.get(CORES[i].codigo) ?? 0)
              return (
                <tr key={i} className={destaque === i ? 'sel' : ''} onClick={() => aoDestacar(destaque === i ? -1 : i)}>
                  <td><button className="cor" aria-pressed={destaque === i}><i className="bead" style={{ borderColor: CORES[i].hex }} /><b>{CORES[i].codigo}</b> {CORES[i].nome}</button></td>
                  <td data-r="Na imagem">{tom ? <i className="bead cheio" style={{ background: tom }} /> : '-'}</td>
                  <td data-r="Trocar por" onClick={e => e.stopPropagation()}>
                    <select aria-label={`Trocar ${rotulo(i)} por`} value={i} onChange={e => aoTrocar(i, Number(e.target.value))}>
                      {CORES.map((_, j) => <option key={j} value={j}>{rotulo(j)}</option>)}
                    </select>
                  </td>
                  <td data-r="Por peça">{n}</td>
                  <td data-r="%">{((n / total) * 100).toFixed(1).replace('.', ',')}%</td>
                  <td data-r="Separar">{precisa}</td>
                  <td data-r="Pacotes">{Math.ceil(precisa / Math.max(1, custos.porPacote))}</td>
                  {saldo && <td data-r="Estoque" className={falta > 0 ? 'falta' : ''}>{falta > 0 ? `faltam ${falta}` : 'tem'}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="linha"><button onClick={copiar}>Copiar lista</button><span className="mut" role="status">{aviso}</span></div>
    </section>
  )
}
