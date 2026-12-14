import { ganhar } from '../jogo'
import { useEffect, useMemo, useRef, useState } from 'react'
import Campo from '../components/Campo'
import UploadImagem, { type Recorte } from '../components/UploadImagem'
import { DEMONSTRACAO, pontosDeTeste, situacao, usarPonto } from '../dados/pontos'
import type { Peca } from '../dados/tipos'
import { separarAssunto, type Mascara } from '../ia/fundo'
import { CORES, contarCores, rotulo, distancia, hexParaRgb, lab } from '../lib/cores'
import { fotoParaMolde, type MoldeFoto, type OpcoesFoto } from '../lib/foto'
import { aplicarMascara } from '../lib/mascara'
import { lerPecaDeBeads, moldeDaPeca } from '../lib/beads'
import { colocarOlhos, type Olho, type TamanhoOlho } from '../lib/olhos'
import { branquear } from '../lib/brancos'
import cascataDeGato from '../ia/rosto-de-gato.json'
import { detalhesDoGato, detectarRosto, type Cascata } from '../lib/gato'
import { impressaoDigital, lerPixels } from '../lib/pixels'
import { cm, numero, placa, type Bead } from '../lib/preco'
import { useLocal } from '../useLocal'

type Ajustes = Omit<OpcoesFoto, 'permitidas'>
const ESTILOS: Record<Ajustes['estilo'], Pick<Ajustes, 'maxCores' | 'contraste' | 'nitidez' | 'contorno'>> = {
  desenho: { maxCores: 18, contraste: 8, nitidez: 0, contorno: true },
  fiel: { maxCores: 28, contraste: 0, nitidez: 40, contorno: false },
}
const PADRAO: Ajustes = { largura: 0, brilho: 0, suavizar: false, removerFundo: false, tolerancia: 14, estilo: 'desenho', fundo: -1, ...ESTILOS.desenho }
const FUNDOS = ['H2', 'C2', 'D19', 'E4', 'B12', 'A3'].map(c => CORES.findIndex(x => x.codigo === c)).filter(i => i >= 0)

const maisParecida = (hex: string) => {
  const alvo = lab(hexParaRgb(hex))
  return CORES.reduce((m, c, i) => (distancia(alvo, lab(hexParaRgb(c.hex))) < distancia(alvo, lab(hexParaRgb(CORES[m].hex))) ? i : m), 0)
}
const IRIS = { Verde: '#8DA33A', Amarelo: '#E5A81C', Azul: '#3B9BE0', Castanho: '#8A4B22', Preto: '#000000' }

/** Foto de um lado, beads do outro, com uma barra para comparar. */
function AntesDepois({ molde, pixels, aoTocar, semDetalhes }: { molde: MoldeFoto; pixels: ImageData; aoTocar?: (p: Olho) => void; semDetalhes?: number[] }) {
  const foto = useRef<HTMLCanvasElement>(null), beads = useRef<HTMLCanvasElement>(null)
  const [corte, setCorte] = useState(50)

  useEffect(() => {
    const s = Math.max(5, Math.floor(1000 / Math.max(molde.largura, molde.altura)))
    const f = foto.current!, b = beads.current!
    f.width = b.width = molde.largura * s
    f.height = b.height = molde.altura * s

    const origem = document.createElement('canvas')
    origem.width = pixels.width
    origem.height = pixels.height
    origem.getContext('2d')!.putImageData(pixels, 0, 0)
    // desenha o mesmo enquadramento que o molde, para os dois lados baterem
    const q = molde.quadro, k = f.width / q.w, l = f.height / q.h
    const x = f.getContext('2d')!
    x.fillStyle = '#fff'
    x.fillRect(0, 0, f.width, f.height)
    x.drawImage(origem, -q.x * k, -q.y * l, pixels.width * k, pixels.height * l)
    // enquanto marca, o que já foi desenhado aparece por cima da foto
    if (aoTocar && semDetalhes) molde.celulas.forEach((v, i) => {
      if (v < 0 || v === semDetalhes[i]) return
      x.fillStyle = CORES[v].hex
      x.fillRect((i % molde.largura) * s, Math.floor(i / molde.largura) * s, s, s)
    })

    const y = b.getContext('2d')!
    // sem bead fica cinza, para não se confundir com o bead branco
    y.fillStyle = '#dcdce8'
    y.fillRect(0, 0, b.width, b.height)
    molde.celulas.forEach((v, i) => {
      const px = (i % molde.largura) * s, py = Math.floor(i / molde.largura) * s
      if (v >= 0) { y.fillStyle = CORES[v].hex; y.fillRect(px, py, s, s) }
      y.strokeStyle = 'rgba(90,90,120,.28)'
      y.strokeRect(px + 0.5, py + 0.5, s, s)
    })
  }, [molde, pixels, aoTocar, semDetalhes])

  return (
    <div className="pilha">
      <div className="antes-depois" style={aoTocar ? { cursor: 'crosshair' } : undefined} onClick={aoTocar && (e => {
        const r = beads.current!.getBoundingClientRect()
        aoTocar({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height })
      })}>
        <canvas ref={beads} aria-label="Molde em beads" />
        <canvas ref={foto} aria-label="Sua foto" style={{ clipPath: `inset(0 ${aoTocar ? 0 : 100 - corte}% 0 0)` }} />
        {!aoTocar && <i style={{ left: `${corte}%` }} />}
      </div>
      <label>Arraste para comparar a foto com os beads<input type="range" min={0} max={100} value={corte} onChange={e => setCorte(Number(e.target.value))} /></label>
    </div>
  )
}

/** `teste`: sem login, não consulta nem gasta pontos. */
export default function Foto({ abrir, teste }: { abrir: (p: Peca) => void; teste: boolean }) {
  const [imagem, setImagem] = useState<HTMLImageElement | null>(null)
  const [codigo, setCodigo] = useState<string | null>(null)
  const [recorte, setRecorte] = useState<Recorte | null>(null)
  const [bead, setBead] = useLocal<Bead>('hama:bead-foto', '5')
  const [a, setA] = useState<Ajustes>(PADRAO)
  const [desligadas] = useLocal<number[]>('hama:desligadas', [])
  const [soMinhas, setSoMinhas] = useState(false)
  const [saldo, setSaldo] = useState<number | null>(null)
  const [liberada, setLiberada] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [aviso, setAviso] = useState('')
  const pedido = useRef(0)
  // desligado por padrão: a IA pode confundir cabelo, pelo ou pétalas com o fundo
  const [semFundo, setSemFundo] = useState(false)
  const [pensando, setPensando] = useState(false)
  const resultado = useRef<HTMLElement>(null)

  const mensagem = (e: unknown) => setAviso(e instanceof Error ? e.message : 'Algo deu errado.')
  useEffect(() => { if (!teste) situacao(null).then(s => setSaldo(s.saldo), mensagem) }, [teste])

  const inteira = useMemo(() => imagem && lerPixels(imagem, recorte), [imagem, recorte])
  // recortada antes da IA: ela olha só o pedaço escolhido
  const recortada = useMemo(() => {
    if (!inteira) return null
    const c = document.createElement('canvas')
    c.width = inteira.width
    c.height = inteira.height
    c.getContext('2d')!.putImageData(inteira, 0, 0)
    return c
  }, [inteira])
  // foto de uma peça de beads: lê bead por bead, sem IA e sem redimensionar
  const [comoFoto, setComoFoto] = useState(false)
  const [olhos, setOlhos] = useState<Olho[]>([])
  const [marcando, setMarcando] = useState(false)
  const [tamanhoOlho, setTamanhoOlho] = useState<TamanhoOlho | null>(null)
  const [iris, setIris] = useState<keyof typeof IRIS | null>(null)
  const [usarAuto, setUsarAuto] = useState(true)
  // null = o app decide (ligado quando acha um gato)
  const [brancos, setBrancos] = useState<boolean | null>(null)
  const [desenhando, setDesenhando] = useState<'olho' | 'focinho'>('olho')
  const peca = useMemo(() => (liberada && inteira ? lerPecaDeBeads(inteira) : null), [liberada, inteira])
  const lendoPeca = !!peca && !comoFoto
  const [daIA, setDaIA] = useState<{ de: HTMLCanvasElement; m: Mascara } | null>(null)

  useEffect(() => {
    if (!liberada || lendoPeca || !semFundo || !recortada || daIA?.de === recortada) return
    let vale = true
    setPensando(true)
    separarAssunto(recortada).then(
      m => { if (vale) setDaIA({ de: recortada, m }) },
      () => { if (vale) { setSemFundo(false); setAviso('Não consegui usar a IA de fundo neste aparelho. O molde saiu com o fundo.') } },
    ).finally(() => { if (vale) setPensando(false) })
    return () => { vale = false; setPensando(false) }
  }, [liberada, lendoPeca, semFundo, recortada, daIA])

  const pixels = useMemo(() => {
    if (!inteira || !semFundo || daIA?.de !== recortada) return inteira
    const r = aplicarMascara(inteira, daIA.m.dados, daIA.m.lado, daIA.m.lado)
    // se a IA não achou um assunto, mantém a imagem inteira
    return r.data.some((v, i) => i % 4 === 3 && v > 127) ? r : inteira
  }, [inteira, recortada, semFundo, daIA])
  const opcoes = useMemo<OpcoesFoto>(() => {
    const todas = CORES.map((_, i) => i)
    return { ...a, permitidas: soMinhas ? todas.filter(i => !desligadas.includes(i)) : todas }
  }, [a, soMinhas, desligadas])
  // o molde só é calculado para fotos já liberadas
  // gato de frente: o app acha sozinho o rosto, os olhos e o nariz
  const gato = useMemo(() => {
    if (!liberada || !inteira || lendoPeca) return null
    const rosto = detectarRosto(inteira, cascataDeGato as Cascata)
    return rosto && { rosto, ...detalhesDoGato(inteira, rosto) }
  }, [liberada, inteira, lendoPeca])
  const branqueando = brancos ?? !!gato
  const semOlhos = useMemo(() => {
    if (!liberada || !pixels) return null
    if (peca && !comoFoto) return moldeDaPeca(peca, opcoes.permitidas, opcoes.fundo)
    return pensando ? null : fotoParaMolde(branqueando ? branquear(pixels) : pixels, opcoes)
  }, [liberada, pixels, opcoes, pensando, peca, comoFoto, branqueando])
  const automaticos = useMemo<Olho[]>(() => {
    if (!gato || !semOlhos || !usarAuto) return []
    const q = semOlhos.quadro
    const dentro = (p: { x: number; y: number }, tipo: 'olho' | 'focinho') => ({ x: (p.x - q.x) / q.w, y: (p.y - q.y) / q.h, tipo })
    return [...gato.olhos.map(p => dentro(p, 'olho')), ...(gato.focinho ? [dentro(gato.focinho, 'focinho')] : [])]
  }, [gato, semOlhos, usarAuto])
  // sem escolha da pessoa, o tamanho acompanha o do rosto no molde
  const beadsDoOlho = gato && semOlhos ? (gato.rosto.w / semOlhos.quadro.w) * semOlhos.largura * 0.15 : 0
  const tamanhoUsado: TamanhoOlho = tamanhoOlho ?? (beadsDoOlho > 5.5 ? 'grande' : beadsDoOlho > 3.4 ? 'medio' : 'pequeno')
  const irisUsada = iris ?? gato?.iris ?? 'Verde'
  const molde = useMemo(() => semOlhos && {
    ...semOlhos,
    celulas: colocarOlhos(semOlhos.celulas, semOlhos.largura, [...automaticos, ...olhos], tamanhoUsado, { iris: maisParecida(IRIS[irisUsada]), preto: maisParecida('#000000'), branco: maisParecida('#FFFFFF'), rosa: maisParecida('#F08FA0') }),
  }, [semOlhos, automaticos, olhos, tamanhoUsado, irisUsada])

  function escolher(arquivo: File) {
    const vez = ++pedido.current
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = async () => {
      URL.revokeObjectURL(url)
      try {
        const foto = await impressaoDigital(arquivo)
        const s = teste ? { saldo: 0, liberada: true } : await situacao(foto)
        if (vez !== pedido.current) return // já escolheram outra
        setImagem(img)
        setCodigo(foto)
        setRecorte(null)
        setA(PADRAO)
        setSemFundo(false)
        setComoFoto(false)
        setOlhos([])
        setMarcando(false)
        setUsarAuto(true)
        setBrancos(null)
        setTamanhoOlho(null)
        setIris(null)
        setDaIA(null)
        setSaldo(s.saldo)
        setLiberada(s.liberada)
        setAviso(!teste && s.liberada ? 'Você já usou um ponto nesta foto: pode ajustar à vontade.' : '')
      } catch (e) { mensagem(e) }
    }
    img.onerror = () => setAviso('Não consegui abrir esse arquivo. Tente PNG ou JPG.')
    img.src = url
  }

  async function gerar() {
    if (!pixels || !codigo || gerando) return
    setGerando(true)
    setAviso('')
    try {
      fotoParaMolde(pixels, opcoes) // se der erro aqui, nenhum ponto é gasto
      setSaldo(await usarPonto(codigo))
      setLiberada(true)
      ganhar('foto')
      // no celular o resultado fica abaixo dos ajustes: leva até ele
      if (window.matchMedia('(max-width: 820px)').matches) setTimeout(() => resultado.current?.scrollIntoView({ behavior: 'smooth' }), 50)
    } catch (e) { mensagem(e) } finally { setGerando(false) }
  }

  const mudar = <K extends keyof Ajustes>(k: K, v: Ajustes[K]) => setA(x => ({ ...x, [k]: v }))
  const regua = (rotulo: string, k: 'brilho' | 'contraste' | 'nitidez' | 'tolerancia', min: number, max: number) => (
    <label>{rotulo}<input type="range" min={min} max={max} value={a[k]} onChange={e => mudar(k, Number(e.target.value))} /></label>
  )

  const total = molde ? molde.celulas.filter(v => v >= 0).length : 0
  const placas = molde ? Math.ceil(molde.largura / placa(bead)) * Math.ceil(molde.altura / placa(bead)) : 0

  return (
    <div className="pilha">
      {teste ? (
        <section className="card pilha">
          <h2>Foto em molde</h2>
          <p className="mut">Modo de teste: sem login e sem gastar pontos.</p>
        </section>
      ) : (
        <section className="card pilha">
          <div className="saldo">
            <h2>Foto em molde</h2>
            <b role="status">{saldo === null ? '…' : `${saldo} ${saldo === 1 ? 'ponto' : 'pontos'}`}</b>
          </div>
          <p className="mut">Cada foto nova usa 1 ponto. Ajustar tamanho, cores ou recorte da mesma foto não gasta outro.</p>
          <details open={saldo === 0}>
            <summary>Comprar pontos</summary>
            <div className="pilha">
              <div className="linha">{[10, 30, 100].map(n => <button key={n} disabled>{n} pontos · preço a definir</button>)}</div>
              <p className="mut">O pagamento ainda não está ligado.</p>
              {DEMONSTRACAO && <button onClick={() => { try { setSaldo(pontosDeTeste()) } catch (e) { mensagem(e) } }}>Ganhar 4 pontos de teste (só demonstração)</button>}
            </div>
          </details>
        </section>
      )}

      <div className="topo">
        <section className="card pilha controles">
          <UploadImagem imagem={imagem} recorte={recorte} aoEscolher={escolher} aoRecortar={r => { setRecorte(r); setOlhos([]) }} />
          {imagem && !liberada && (
            <>
              <p className="mut">Dica: use uma foto nítida, bem iluminada, e recorte bem perto do que importa.</p>
              <button className="pri" disabled={gerando || !saldo} onClick={() => void gerar()}>{gerando ? 'Gerando…' : 'Gerar molde (usa 1 ponto)'}</button>
            </>
          )}
          <p className="mut" role="status">{aviso}</p>
          {liberada && imagem && (
            <>
              <div className="linha">
                {(['2.6', '5'] as const).map(b => <button key={b} aria-pressed={bead === b} onClick={() => setBead(b)}>{b === '5' ? 'Midi 5 mm' : 'Mini 2,6 mm'}</button>)}
              </div>
              {peca && (
                <>
                  <p role="status">{lendoPeca ? `Reconheci uma peça de beads: li ${peca.largura} × ${peca.altura}, um quadradinho para cada bead.` : 'Tratando como foto comum.'}</p>
                  <label className="check"><input type="checkbox" checked={lendoPeca} onChange={e => setComoFoto(!e.target.checked)} /> Copiar bead por bead</label>
                </>
              )}
              {lendoPeca ? (
                <>
                  <label>Cor do fundo
                    <select value={a.fundo} onChange={e => mudar('fundo', Number(e.target.value))}>
                      <option value={-1}>Sem beads no fundo</option>
                      {FUNDOS.map(i => <option key={i} value={i}>{rotulo(i)}</option>)}
                    </select>
                  </label>
                  <label className="check"><input type="checkbox" checked={soMinhas} onChange={e => setSoMinhas(e.target.checked)} /> Só as cores que eu tenho</label>
                </>
              ) : <>
              <b>Estilo</b>
              <div className="linha">
                {(['desenho', 'fiel'] as const).map(e => <button key={e} aria-pressed={a.estilo === e} onClick={() => setA(x => ({ ...x, estilo: e, ...ESTILOS[e] }))}>{e === 'desenho' ? 'Desenho' : 'Foto fiel'}</button>)}
              </div>
              <label className="check"><input type="checkbox" checked={semFundo} onChange={e => { setSemFundo(e.target.checked); setAviso('') }} /> Tirar o fundo (IA)</label>
              <p className="mut">{semFundo ? 'Confira o resultado: se sumir cabelo, rabo ou pétalas, desmarque.' : 'Marque só se houver um fundo atrás do assunto. A imagem inteira é convertida enquanto estiver desmarcado.'}</p>
              <label className="check"><input type="checkbox" checked={branqueando} onChange={e => setBrancos(e.target.checked)} /> Deixar o branco mais branco</label>
              <label className="check"><input type="checkbox" checked={a.contorno} onChange={e => mudar('contorno', e.target.checked)} /> Contorno escuro</label>
              <label>Cor do fundo
                <select value={a.fundo} onChange={e => mudar('fundo', Number(e.target.value))}>
                  <option value={-1}>Sem beads no fundo</option>
                  {FUNDOS.map(i => <option key={i} value={i}>{rotulo(i)}</option>)}
                </select>
              </label>
              <b>Tamanho (mais beads, mais detalhes)</b>
              <div className="linha">
                {[1, 2, 3, 4].map(n => <button key={n} aria-pressed={a.largura === n * placa(bead)} onClick={() => mudar('largura', n * placa(bead))}>{n} {n === 1 ? 'placa' : 'placas'}</button>)}
              </div>
              <Campo rotulo="Largura (beads)" valor={molde?.largura ?? a.largura} aoMudar={v => mudar('largura', v)} />
              <Campo rotulo="Máximo de cores" valor={a.maxCores} aoMudar={v => mudar('maxCores', Math.min(60, Math.max(2, Math.round(v))))} />
              {regua('Brilho', 'brilho', -50, 50)}
              {regua('Contraste', 'contraste', -50, 50)}
              {a.estilo === 'fiel' && regua('Realce dos detalhes', 'nitidez', 0, 100)}
              {a.estilo === 'fiel' && <label className="check"><input type="checkbox" checked={a.suavizar} onChange={e => mudar('suavizar', e.target.checked)} /> Suavizar degradês (mistura beads)</label>}
              <label className="check"><input type="checkbox" checked={soMinhas} onChange={e => setSoMinhas(e.target.checked)} /> Só as cores que eu tenho</label>
              {!semFundo && <label className="check"><input type="checkbox" checked={a.removerFundo} onChange={e => mudar('removerFundo', e.target.checked)} /> Remover fundo liso (sem IA)</label>}
              {!semFundo && a.removerFundo && regua('Força da remoção', 'tolerancia', 2, 60)}
              <button onClick={() => { setA(PADRAO); setSemFundo(false) }}>Voltar aos ajustes iniciais</button>
              </>}
            </>
          )}
        </section>

        <section className="card pilha" ref={resultado}>
          {!molde || !inteira ? <p className="mut" role="status">{pensando ? 'A IA está separando o assunto do fundo… na primeira vez pode demorar um pouco.' : imagem ? 'Gere o molde para ver o resultado.' : 'Envie uma foto: do seu pet, de uma pessoa, de um desenho, do que quiser.'}</p> : (
            <>
              <div className="resumo">
                <div><span>Tamanho</span><b>{numero(cm(molde.largura, bead))} × {numero(cm(molde.altura, bead))} cm</b></div>
                <div><span>Beads</span><b>{total}</b></div>
                <div><span>Cores</span><b>{contarCores(molde.celulas).length}</b></div>
                <div><span>Placas</span><b>{placas}</b></div>
              </div>
              <div className="pilha">
                <div className="linha">
                  <button className={marcando || olhos.length || gato ? undefined : 'pri'} aria-pressed={marcando} onClick={() => setMarcando(m => !m)}>{marcando ? 'Pronto, ver o molde' : gato ? 'Ajustar olhos' : 'Os olhos sumiram? Toque aqui'}</button>
                  {gato && <button onClick={() => setUsarAuto(v => !v)}>{usarAuto ? 'Tirar os automáticos' : 'Colocar os automáticos'}</button>}
                  {olhos.length > 0 && <button onClick={() => setOlhos(v => v.slice(0, -1))}>Desfazer o último</button>}
                </div>
                {(marcando || olhos.length > 0 || automaticos.length > 0) && (
                  <>
                    <p className="mut" role="status">{marcando ? `Toque na foto, no centro ${desenhando === 'olho' ? 'de cada olho' : 'do focinho'}.` : automaticos.length ? 'Achei um gato: já desenhei os olhos' + (gato?.focinho ? ' e o nariz.' : '.') : 'Detalhes desenhados.'}</p>
                    <div className="linha">{(['olho', 'focinho'] as const).map(t => <button key={t} aria-pressed={desenhando === t} onClick={() => setDesenhando(t)}>{t === 'olho' ? 'Olho' : 'Focinho rosa'}</button>)}</div>
                    <div className="linha">{(['pequeno', 'medio', 'grande'] as const).map(t => <button key={t} aria-pressed={tamanhoUsado === t} onClick={() => setTamanhoOlho(t)}>{t === 'medio' ? 'Médio' : t === 'grande' ? 'Grande' : 'Pequeno'}</button>)}</div>
                    <div className="linha">{(Object.keys(IRIS) as (keyof typeof IRIS)[]).map(c => <button key={c} aria-pressed={irisUsada === c} onClick={() => setIris(c)}>{c}</button>)}</div>
                  </>
                )}
              </div>
              <AntesDepois molde={molde} pixels={inteira} semDetalhes={semOlhos?.celulas} aoTocar={marcando ? p => setOlhos(v => [...v, { ...p, tipo: desenhando }]) : undefined} />
              <button className="pri" onClick={() => abrir({
                id: '', nome: 'Molde da foto', bead, largura: molde.largura, altura: molde.altura, celulas: molde.celulas, total, preco: 0,
              })}>Fazer este molde: cores, montagem e PDF</button>
              <p className="mut">A tela mostra tons aproximados. Confira as cores com os seus beads antes de comprar.</p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
