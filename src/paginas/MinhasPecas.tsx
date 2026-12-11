import { useCallback, useEffect, useState } from 'react'
import BaixaEstoque from '../components/BaixaEstoque'
import Montagem from '../components/Montagem'
import BotaoConfirmar from '../components/BotaoConfirmar'
import ImagemSalva from '../components/ImagemSalva'
import Miniatura from '../components/Miniatura'
import { despublicar, pecasPublicadas, publicar } from '../dados/galeria'
import { apagarImagem } from '../dados/imagens'
import type { Peca } from '../dados/tipos'
import { useTabela } from '../dados/useTabela'
import { normalizar } from '../lib/busca'
import { cm, numero, reais } from '../lib/preco'

export default function MinhasPecas({ abrir }: { abrir: (p: Peca) => void }) {
  const { itens, erro, remover } = useTabela('pecas')
  const [publicadas, setPublicadas] = useState(new Set<string>())
  const [texto, setTexto] = useState('')
  const [aviso, setAviso] = useState('')
  const [publicando, setPublicando] = useState<string | null>(null)
  const [direito, setDireito] = useState(false)
  const [comImagem, setComImagem] = useState(false)

  const [montando, setMontando] = useState<Peca | null>(null)
  const fechar = useCallback(() => setMontando(null), [])

  const mensagem = (e: unknown) => setAviso(e instanceof Error ? e.message : 'Algo deu errado.')
  const atualizar = () => pecasPublicadas().then(setPublicadas, mensagem)
  useEffect(() => { void atualizar() }, [])

  async function agir(acao: () => Promise<void>, ok: string) {
    try {
      await acao()
      setAviso(ok)
      setPublicando(null)
      await atualizar()
    } catch (e) { mensagem(e) }
  }

  async function apagar(p: Peca) {
    try {
      await despublicar(p.id)
      if (!(await remover(p.id))) return
      if (p.imagem) await apagarImagem(p.imagem)
    } catch (e) { mensagem(e) }
  }

  const visiveis = itens.filter(p => normalizar([p.nome, ...(p.etiquetas ?? [])].join(' ')).includes(normalizar(texto)))

  return (
    <section className="card">
      <h2>Minhas peças</h2>
      <input type="search" aria-label="Buscar nas minhas peças" placeholder="Buscar por nome ou etiqueta" value={texto} onChange={e => setTexto(e.target.value)} />
      <p className="mut" role="status">{erro || aviso}</p>
      {!itens.length && <p className="mut">Nenhuma peça salva ainda. Salve uma na calculadora.</p>}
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
              {publicadas.has(p.id)
                ? <button onClick={() => void agir(() => despublicar(p.id), 'Peça retirada da galeria.')}>Despublicar</button>
                : <button onClick={() => { setPublicando(p.id); setDireito(false); setComImagem(false) }}>Publicar</button>}
              <BotaoConfirmar texto="Apagar" aoConfirmar={() => void apagar(p)} />
            </div>
            <BaixaEstoque celulas={p.celulas} bead={p.bead} />
            {publicando === p.id && (
              <div className="pilha">
                <p className="mut">O molde ficará visível para todos. O preço não aparece.</p>
                {p.imagem && <label className="check"><input type="checkbox" checked={comImagem} onChange={e => setComImagem(e.target.checked)} /> Mostrar a imagem original</label>}
                <label className="check"><input type="checkbox" checked={direito} onChange={e => setDireito(e.target.checked)} /> Tenho o direito de publicar este desenho</label>
                <div className="linha">
                  <button className="pri" disabled={!direito} onClick={() => void agir(() => publicar(p, comImagem), 'Peça publicada na galeria.')}>Confirmar</button>
                  <button onClick={() => setPublicando(null)}>Cancelar</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      {montando && <Montagem largura={montando.largura} altura={montando.altura} celulas={montando.celulas} bead={montando.bead} logado fechar={fechar} />}
    </section>
  )
}
