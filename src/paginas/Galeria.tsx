import { useEffect, useState } from 'react'
import ImagemSalva from '../components/ImagemSalva'
import Miniatura from '../components/Miniatura'
import { buscarGaleria, denunciar } from '../dados/galeria'
import { supabase } from '../dados/supabase'
import type { Peca, Publicacao } from '../dados/tipos'
import { FILTRO_VAZIO, type Filtro } from '../lib/busca'
import { CORES, rotulo } from '../lib/cores'
import { cm, numero } from '../lib/preco'

export default function Galeria({ logado, usar }: { logado: boolean; usar: (p: Peca) => void }) {
  const [filtro, setFiltro] = useState<Filtro>(FILTRO_VAZIO)
  const [pagina, setPagina] = useState(0)
  const [itens, setItens] = useState<Publicacao[]>([])
  const [temMais, setTemMais] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [aviso, setAviso] = useState('')
  const [denunciando, setDenunciando] = useState<string | null>(null)
  const [motivo, setMotivo] = useState('')

  useEffect(() => {
    let vivo = true
    setCarregando(true)
    // espera a pessoa parar de digitar
    const espera = setTimeout(() => {
      buscarGaleria(filtro, pagina).then(
        r => {
          if (!vivo) return
          setItens(antes => (pagina ? [...antes, ...r.itens] : r.itens))
          setTemMais(r.temMais)
          setCarregando(false)
        },
        (e: Error) => { if (vivo) { setAviso(e.message); setCarregando(false) } },
      )
    }, 250)
    return () => { vivo = false; clearTimeout(espera) }
  }, [filtro, pagina])

  const mudar = (f: Partial<Filtro>) => { setFiltro({ ...filtro, ...f }); setPagina(0) }

  async function enviarDenuncia(id: string) {
    try {
      await denunciar(id, motivo.trim())
      setAviso('Denúncia enviada. Obrigada.')
      setDenunciando(null)
    } catch (e) { setAviso(e instanceof Error ? e.message : 'Não foi possível enviar.') }
  }

  return (
    <section className="card">
      <h2>Galeria</h2>
      {!supabase && <p className="mut">Modo de experiência: a galeria mostra só o que foi publicado neste navegador.</p>}
      <div className="linha">
        <label>Buscar<input type="search" placeholder="nome ou etiqueta" value={filtro.texto} onChange={e => mudar({ texto: e.target.value })} /></label>
        <label>Bead
          <select value={filtro.bead} onChange={e => mudar({ bead: e.target.value as Filtro['bead'] })}>
            <option value="">Todos</option><option value="5">5 mm</option><option value="2.6">2,6 mm</option>
          </select>
        </label>
        <label>Usa a cor
          <select value={filtro.cor} onChange={e => mudar({ cor: e.target.value })}>
            <option value="">Qualquer</option>
            {CORES.map((c, i) => <option key={c.codigo} value={c.codigo}>{rotulo(i)}</option>)}
          </select>
        </label>
        <label>Tamanho
          <select value={filtro.maxCm} onChange={e => mudar({ maxCm: Number(e.target.value) })}>
            <option value={0}>Qualquer</option><option value={5}>até 5 cm</option><option value={10}>até 10 cm</option><option value={20}>até 20 cm</option>
          </select>
        </label>
      </div>
      <p className="mut" role="status">{aviso || (carregando ? 'Buscando…' : !itens.length ? 'Nada encontrado.' : '')}</p>
      <div className="grade">
        {itens.map(p => (
          <article key={p.id}>
            <Miniatura largura={p.largura} altura={p.altura} celulas={p.celulas} />
            {p.imagem && <ImagemSalva imagem={p.imagem} titulo={p.titulo} />}
            <b>{p.titulo}</b>
            <span className="mut">por {p.autor}</span>
            {!!p.etiquetas.length && <span className="mut">{p.etiquetas.join(', ')}</span>}
            <span className="mut">{numero(cm(p.largura, p.bead))} × {numero(cm(p.altura, p.bead))} cm · {p.total} beads · {p.bead.replace('.', ',')} mm</span>
            <div className="linha">
              <button onClick={() => usar({ id: '', nome: p.titulo, bead: p.bead, largura: p.largura, altura: p.altura, celulas: p.celulas, total: p.total, preco: 0, etiquetas: p.etiquetas })}>Usar molde</button>
              {supabase && logado && <button onClick={() => { setDenunciando(p.id); setMotivo(''); setAviso('') }}>Denunciar</button>}
            </div>
            {denunciando === p.id && (
              <div className="pilha">
                <label>Qual é o problema?<input maxLength={300} value={motivo} onChange={e => setMotivo(e.target.value)} /></label>
                <div className="linha">
                  <button className="pri" disabled={motivo.trim().length < 3} onClick={() => void enviarDenuncia(p.id)}>Enviar</button>
                  <button onClick={() => setDenunciando(null)}>Cancelar</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      {temMais && <button disabled={carregando} onClick={() => setPagina(pagina + 1)}>Ver mais</button>}
    </section>
  )
}
