import { useCallback, useState } from 'react'
import BaixaEstoque from '../components/BaixaEstoque'
import Montagem from '../components/Montagem'
import BotaoConfirmar from '../components/BotaoConfirmar'
import ImagemSalva from '../components/ImagemSalva'
import Miniatura from '../components/Miniatura'
import type { Peca } from '../dados/tipos'
import { useTabela } from '../dados/useTabela'
import { normalizar } from '../lib/busca'
import { cm, numero, reais } from '../lib/preco'

export default function MinhasPecas({ abrir }: { abrir: (p: Peca) => void }) {
  const { itens, erro, remover } = useTabela('pecas')
  const [texto, setTexto] = useState('')

  const [montando, setMontando] = useState<Peca | null>(null)
  const fechar = useCallback(() => setMontando(null), [])

  const apagar = async (p: Peca) => { await remover(p.id) }

  const visiveis = itens.filter(p => normalizar([p.nome, ...(p.etiquetas ?? [])].join(' ')).includes(normalizar(texto)))

  return (
    <section className="card">
      <h2>Minhas peças</h2>
      <input type="search" aria-label="Buscar nas minhas peças" placeholder="Buscar por nome ou etiqueta" value={texto} onChange={e => setTexto(e.target.value)} />
      <p className="mut" role="status">{erro}</p>
      {!itens.length && <p className="mut">Nenhuma peça salva ainda. Salve uma na calculadora: ela fica guardada neste navegador.</p>}
      <div className="grade">
        {visiveis.map(p => (
          <article key={p.id}>
            <Miniatura largura={p.largura} altura={p.altura} celulas={p.celulas} />
            {p.imagem && <ImagemSalva imagem={p.imagem} titulo={p.nome} />}
            <b>{p.nome}</b>
            {!!p.etiquetas?.length && <span className="mut">{p.etiquetas.join(', ')}</span>}
            <span className="mut">{numero(cm(p.largura, p.bead))} × {numero(cm(p.altura, p.bead))} cm · {p.total} beads · {reais(Number(p.preco))}</span>
            <div className="linha">
              <button onClick={() => abrir(p)}>Abrir</button>
              <button onClick={() => setMontando(p)}>Montar</button>
              <BotaoConfirmar texto="Apagar" aoConfirmar={() => void apagar(p)} />
            </div>
            <BaixaEstoque celulas={p.celulas} bead={p.bead} />
          </article>
        ))}
      </div>
      {montando && <Montagem largura={montando.largura} altura={montando.altura} celulas={montando.celulas} bead={montando.bead} fechar={fechar} />}
    </section>
  )
}
