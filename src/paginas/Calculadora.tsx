import { useCallback, useEffect, useMemo, useState } from 'react'
import Campo from '../components/Campo'
import CartaoVenda from '../components/CartaoVenda'
import Montagem from '../components/Montagem'
import Placas from '../components/Placas'
import ListaCores from '../components/ListaCores'
import Molde from '../components/Molde'
import PainelPreco from '../components/PainelPreco'
import UploadImagem, { type Recorte } from '../components/UploadImagem'
import { apagarImagem, comprimir, enviarImagem, urlImagem } from '../dados/imagens'
import { salvar } from '../dados/repositorio'
import type { Peca } from '../dados/tipos'
import { lerPixels } from '../lib/pixels'
import { lerEtiquetas } from '../lib/busca'
import { CORES } from '../lib/cores'
import { exemplo } from '../lib/exemplo'
import { desfazer, registrar, type Edicao } from '../lib/historico'
import { gerarMolde, type Molde as TMolde, type Tamanho } from '../lib/imagem'
import { dividirPlacas } from '../lib/placas'
import { CUSTOS_PADRAO, calcularPreco, cm, numero, reais, type Bead } from '../lib/preco'
import { ganhar } from '../jogo'
import { useLocal } from '../useLocal'

type Imagem = HTMLImageElement | HTMLCanvasElement

/** Lê uma imagem já salva para poder gravar uma cópia. */
function copiar(url: string): Promise<string> {
  return new Promise((ok, erro) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => ok(comprimir(img))
    img.onerror = () => erro(new Error('Não consegui ler a imagem salva.'))
    img.src = url
  })
}

export default function Calculadora({ aberta, logado, pedirLogin }: { aberta: Peca | null; logado: boolean; pedirLogin: () => void }) {
  const [imagem, setImagem] = useState<Imagem | null>(() => exemplo())
  const [nomeImagem, setNomeImagem] = useState('Exemplo: um morango. Envie sua imagem para substituir.')
  const [recorte, setRecorte] = useState<Recorte | null>(null)
  const [tamanho, setTamanho] = useState<Tamanho>({ tipo: 'auto' })
  const [bead, setBead] = useLocal<Bead>('hama:bead', '5')
  const [custos, setCustos] = useLocal('hama:custos', CUSTOS_PADRAO)
  const [desligadas, setDesligadas] = useLocal<number[]>('hama:desligadas', [])
  const [removerFundo, setRemoverFundo] = useState(true)
  const [tolerancia, setTolerancia] = useState(14)
  const [maxCores, setMaxCores] = useState(30)
  const [modo, setModo] = useState<'desenho' | 'foto'>('desenho')
  const [pecas, setPecas] = useState(1)
  const [destaque, setDestaque] = useState(-1)
  const [nome, setNome] = useState('')
  const [etiquetas, setEtiquetas] = useState('')
  const [fotoOrigem, setFotoOrigem] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  // no celular começa fechado, para o molde aparecer logo
  const [ajustes, setAjustes] = useState(() => !window.matchMedia('(max-width: 820px)').matches)
  const [aviso, setAviso] = useState('')
  const [salva, setSalva] = useState<TMolde | null>(null)
  const [edicao, setEdicao] = useState<(Edicao & { base: TMolde }) | null>(null)
  const [montando, setMontando] = useState<number | null>(null)

  const pixels = useMemo(() => imagem && lerPixels(imagem, recorte), [imagem, recorte])
  const gerado = useMemo(() => {
    if (!pixels) return null
    const permitidas = CORES.map((_, i) => i).filter(i => !desligadas.includes(i))
    return gerarMolde(pixels, tamanho, { removerFundo, tolerancia, maxCores, modo, permitidas })
  }, [pixels, tamanho, removerFundo, tolerancia, maxCores, modo, desligadas])

  // abrir uma peça salva
  useEffect(() => {
    if (!aberta) return
    setSalva({ largura: aberta.largura, altura: aberta.altura, celulas: aberta.celulas, lidas: [], contado: false, temGrade: false })
    setBead(aberta.bead)
    setNome(aberta.nome)
    setEtiquetas(aberta.etiquetas?.join(', ') ?? '')
    setFotoOrigem(aberta.imagem ?? null)
    setAviso('')
    setImagem(null)
    setNomeImagem(`Peça salva: ${aberta.nome}`)
  }, [aberta, setBead])

  const base = salva ?? gerado
  const celulas = base ? (edicao?.base === base ? edicao.celulas : base.celulas) : []

  const mudarCelulas = useCallback((f: (c: number[]) => number[], mesmoTraco = false) => {
    if (!base) return
    setEdicao(e => {
      const atual = e?.base === base ? e : { celulas: base.celulas, passado: [] }
      return { base, ...registrar(atual, f(atual.celulas), mesmoTraco) }
    })
  }, [base])
  const voltar = useCallback(() => setEdicao(e => (e && e.base === base ? { base: e.base, ...desfazer(e) } : e)), [base])
  const fecharMontagem = useCallback(() => setMontando(null), [])

  function escolher(arquivo: File) {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      setImagem(img)
      ganhar('imagem')
      setSalva(null)
      setRecorte(null)
      setTamanho({ tipo: 'auto' })
      setNome('')
      setEtiquetas('')
      setFotoOrigem(null)
      setAviso('')
      setDestaque(-1)
      setNomeImagem(`Sua imagem: ${arquivo.name}`)
    }
    img.onerror = () => setNomeImagem('Não consegui abrir esse arquivo. Tente PNG ou JPG.')
    img.src = url
  }

  const total = celulas.filter(v => v >= 0).length
  const preco = calcularPreco(total, custos[bead]).preco

  async function guardar() {
    if (!base || guardando) return
    setGuardando(true)
    let nova: string | null = null
    try {
      // cada peça salva tem o seu próprio arquivo de imagem
      if (imagem) nova = await enviarImagem(comprimir(imagem, recorte))
      else if (fotoOrigem) {
        const url = await urlImagem(fotoOrigem)
        if (url) nova = await enviarImagem(await copiar(url))
      }
      await salvar('pecas', {
        nome: nome.trim().slice(0, 80) || 'Sem nome', bead, largura: base.largura, altura: base.altura, celulas, total,
        preco: Math.round(preco * 100) / 100, etiquetas: lerEtiquetas(etiquetas), imagem: nova,
      })
      setAviso('Peça salva em “Minhas peças”.')
      ganhar('salvar')
    } catch (e) {
      if (nova) await apagarImagem(nova).catch(() => {})
      setAviso(e instanceof Error ? e.message : 'Não foi possível salvar.')
    } finally {
      setGuardando(false)
    }
  }

  const largura = base?.largura ?? 16, altura = base?.altura ?? 16
  const placas = dividirPlacas(largura, altura, celulas, bead)
  const redimensionar = (t: Tamanho) => { setTamanho(t); setDestaque(-1); ganhar('tamanho') }

  return (
    <div className="pilha">
      <div className="topo">
        <section className="card pilha controles">
          <h2 className="h2-num"><b className="num">1</b>Sua imagem</h2>
          <UploadImagem imagem={imagem} recorte={recorte} aoEscolher={escolher} aoRecortar={r => { setRecorte(r); setTamanho({ tipo: 'auto' }) }} />
          <div className="linha">
            {(['2.6', '5'] as const).map(b => <button key={b} aria-pressed={bead === b} onClick={() => { setBead(b); ganhar('tamanho') }}>{b === '5' ? 'Midi 5 mm' : 'Mini 2,6 mm'}</button>)}
          </div>
          {!salva && (
            <>
              <p className="mut" role="status">
                {gerado?.contado ? `Contei os quadradinhos da imagem: ${largura} × ${altura}.` : gerado?.temGrade ? 'Tamanho definido por você.' : 'Não encontrei quadradinhos nesta imagem. Digite o tamanho.'}
              </p>
              {gerado && !gerado.contado && gerado.temGrade && <button onClick={() => redimensionar({ tipo: 'auto' })}>Voltar à contagem da imagem</button>}
              <details className="ajustes" open={ajustes} onToggle={e => setAjustes(e.currentTarget.open)}>
              <summary>Tamanho e ajustes</summary>
              <div className="pilha">
              <div className="g2">
                <Campo rotulo="Largura (beads)" valor={largura} aoMudar={v => redimensionar({ tipo: 'largura', valor: v })} />
                <Campo rotulo="Altura (beads)" valor={altura} aoMudar={v => redimensionar({ tipo: 'altura', valor: v })} />
                <Campo rotulo="Largura (cm)" valor={cm(largura, bead)} passo={0.5} aoMudar={v => redimensionar({ tipo: 'largura', valor: v / cm(1, bead) })} />
                <Campo rotulo="Altura (cm)" valor={cm(altura, bead)} passo={0.5} aoMudar={v => redimensionar({ tipo: 'altura', valor: v / cm(1, bead) })} />
              </div>
              <Campo rotulo="Máximo de cores" valor={maxCores} aoMudar={v => setMaxCores(Math.min(221, Math.max(2, Math.round(v))))} />
              <label>Tipo de imagem
                <select value={modo} onChange={e => setModo(e.target.value as 'desenho' | 'foto')}>
                  <option value="desenho">Desenho ou logo (cores chapadas)</option>
                  <option value="foto">Foto (mistura os tons)</option>
                </select>
              </label>
              <label className="check"><input type="checkbox" checked={removerFundo} onChange={e => setRemoverFundo(e.target.checked)} /> Remover o fundo</label>
              <label>Força da remoção do fundo<input type="range" min={2} max={60} value={tolerancia} onChange={e => setTolerancia(Number(e.target.value))} /></label>
              </div>
              </details>
              <details>
                <summary>Cores que eu tenho</summary>
                <div className="linha"><button onClick={() => setDesligadas([])}>Marcar todas</button><button onClick={() => setDesligadas(CORES.map((_, i) => i))}>Desmarcar todas</button></div>
                <div className="paleta">
                  {CORES.map((c, i) => (
                    <button key={c.codigo} title={c.nome} aria-pressed={!desligadas.includes(i)}
                      onClick={() => setDesligadas(d => (d.includes(i) ? d.filter(x => x !== i) : [...d, i]))}>
                      <i className="bead" style={{ borderColor: c.hex }} />{c.codigo}
                    </button>
                  ))}
                </div>
              </details>
            </>
          )}
        </section>

        <section className="card pilha">
          <h2 className="h2-num"><b className="num">2</b>Seu molde</h2>
          <p className="mut">{nomeImagem}</p>
          <div className="resumo">
            <div><span>Tamanho</span><b>{numero(cm(largura, bead))} × {numero(cm(altura, bead))} cm</b></div>
            <div><span>Quadradinhos</span><b>{largura} × {altura}</b></div>
            <div><span>Total de beads</span><b>{total}</b></div>
            <div><span>Preço sugerido</span><b>{reais(preco)}</b></div>
          </div>
          {base && <Molde largura={base.largura} altura={base.altura} celulas={celulas} bead={bead} destaque={destaque}
            aoEditar={(k, cor, mesmoTraco) => mudarCelulas(c => c.map((v, i) => (i === k ? cor : v)), mesmoTraco)}
            podeDesfazer={edicao?.base === base && edicao.passado.length > 0} aoDesfazer={voltar} />}
          {total > 0 && <button className="pri montar" onClick={() => { setMontando(0); ganhar('montar') }}>Modo montagem</button>}
          {!logado && <button onClick={pedirLogin}>Entre ou cadastre-se para salvar esta peça</button>}
          {logado && (
            <div className="linha">
              <input aria-label="Nome da peça" placeholder="Nome da peça" value={nome} onChange={e => setNome(e.target.value)} />
              <input aria-label="Etiquetas" placeholder="Etiquetas: fruta, chaveiro" value={etiquetas} onChange={e => setEtiquetas(e.target.value)} />
              <button disabled={guardando} onClick={() => void guardar()}>{guardando ? 'Salvando…' : 'Salvar peça'}</button>
              <span className="mut" role="status">{aviso}</span>
            </div>
          )}
        </section>
      </div>

      {placas.length > 1 && <Placas placas={placas} montar={n => { setMontando(n); ganhar('montar') }} />}

      {base && total > 0 && <CartaoVenda molde={{ largura, altura, celulas }} bead={bead} nome={nome} preco={preco} />}

      {base && montando !== null && <Montagem largura={largura} altura={altura} celulas={celulas} bead={bead} placaInicial={montando} logado={logado} fechar={fecharMontagem} />}

      <ListaCores celulas={celulas} lidas={base?.lidas ?? []} bead={bead} pecas={pecas} custos={custos[bead]} destaque={destaque}
        temEstoque={logado} aoDestacar={setDestaque}
        aoTrocar={(de, para) => { mudarCelulas(c => c.map(v => (v === de ? para : v))); setDestaque(-1) }} />

      <PainelPreco celulas={celulas} largura={largura} altura={altura} bead={bead} custos={custos[bead]}
        aoMudarCustos={c => setCustos({ ...custos, [bead]: c })} pecas={pecas} aoMudarPecas={setPecas} />
    </div>
  )
}
