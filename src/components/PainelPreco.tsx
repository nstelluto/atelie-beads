import { contarCores, rotulo } from '../lib/cores'
import { calcularPreco, placa, reais, type Bead, type Custos } from '../lib/preco'
import Campo from './Campo'

const CAMPOS: [keyof Custos, string][] = [
  ['pacote', 'Preço do pacote (R$)'], ['porPacote', 'Beads por pacote'], ['acessorios', 'Argola, corrente etc. (R$)'], ['embalagem', 'Embalagem (R$)'],
  ['hora', 'Sua hora de trabalho (R$)'], ['porMinuto', 'Beads montados por minuto'], ['acabamento', 'Passar e acabar (min)'],
  ['lucro', 'Lucro sobre o custo (%)'], ['taxa', 'Taxa da loja ou cartão (%)'], ['sobra', 'Sobra de beads (%)'],
]

interface Props {
  celulas: number[]
  largura: number
  altura: number
  bead: Bead
  custos: Custos
  aoMudarCustos: (c: Custos) => void
  pecas: number
  aoMudarPecas: (n: number) => void
}

export default function PainelPreco({ celulas, largura, altura, bead, custos, aoMudarCustos, pecas, aoMudarPecas }: Props) {
  const lista = contarCores(celulas)
  const total = lista.reduce((a, b) => a + b[1], 0)
  const r = calcularPreco(total, custos)
  const lado = placa(bead)
  const bx = Math.ceil(largura / lado), by = Math.ceil(altura / lado)
  const minutos = Math.round(r.minutos)

  return (
    <div className="duas">
      <section className="card">
        <h2 className="h2-num"><b className="num">4</b>Custos e preço</h2>
        <p className="mut">Os valores iniciais são exemplos. Troque pelos seus.</p>
        <div className="g2">
          {CAMPOS.map(([k, nome]) => <Campo key={k} rotulo={nome} valor={custos[k]} passo={0.1} aoMudar={v => aoMudarCustos({ ...custos, [k]: v })} />)}
          <Campo rotulo="Quantidade de peças" valor={pecas} aoMudar={v => aoMudarPecas(Math.max(1, Math.round(v)))} />
        </div>
      </section>
      <section className="card">
        <h2>Quanto cobrar por peça</h2>
        <p className="preco">{reais(r.preco)}</p>
        {pecas > 1 && <p className="mut">Pedido de {pecas} peças: {reais(r.preco * pecas)}</p>}
        <dl>
          <dt>Beads (com sobra)</dt><dd>{reais(r.beads)}</dd>
          <dt>Argola e acessórios</dt><dd>{reais(custos.acessorios)}</dd>
          <dt>Embalagem</dt><dd>{reais(custos.embalagem)}</dd>
          <dt>Mão de obra</dt><dd>{reais(r.maoDeObra)}</dd>
          <dt>Custo total</dt><dd>{reais(r.custo)}</dd>
          <dt>Lucro</dt><dd>{reais(r.valorLucro)}</dd>
          <dt>Taxa</dt><dd>{reais(r.valorTaxa)}</dd>
        </dl>
        <h2>Detalhes para montar</h2>
        <dl>
          <dt>Cores diferentes</dt><dd>{lista.length}</dd>
          <dt>Cor principal</dt><dd>{lista[0] ? rotulo(lista[0][0]) : '-'}</dd>
          <dt>Placas {lado} × {lado}</dt><dd>{bx * by} ({bx} × {by})</dd>
          <dt>Tempo por peça</dt><dd>{minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h ${minutos % 60} min`}</dd>
        </dl>
        <p className="mut">Medidas aproximadas: o ferro pode alterar um pouco o tamanho.</p>
      </section>
    </div>
  )
}
