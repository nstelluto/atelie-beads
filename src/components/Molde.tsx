import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { baixar, paraPNG } from '../lib/baixar'
import { CORES, contarCores, rotulo } from '../lib/cores'
import { MARGEM, desenharMolde, folhaPNG } from '../lib/desenho'
import { gerarPDF } from '../lib/pdf'
import { ganhar } from '../jogo'
import type { Bead } from '../lib/preco'

interface Props {
  largura: number
  altura: number
  celulas: number[]
  bead: Bead
  destaque: number
  aoEditar: (indice: number, cor: number, mesmoTraco: boolean) => void
  podeDesfazer: boolean
  aoDesfazer: () => void
}

export default function Molde({ largura, altura, celulas, bead, destaque, aoEditar, podeDesfazer, aoDesfazer }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const [ferramenta, setFerramenta] = useState<'Ver' | 'Pintar' | 'Apagar'>('Ver')
  const [pincel, setPincel] = useState<number | null>(null)
  const [escolhido, setZoom] = useState<number | null>(null)
  const [ajuste, setAjuste] = useState(24)
  const placa = useRef<HTMLDivElement>(null)
  const [codigos, setCodigos] = useState(true)
  const [info, setInfo] = useState('Cada quadradinho é um bead. As linhas fortes marcam grupos de 10.')
  const apertado = useRef(false)
  const traco = useRef(false) // já mudou algo neste arrasto?
  const [passo, setPasso] = useState<number | null>(null)

  const usadas = contarCores(celulas).map(([i]) => i)
  const corPincel = pincel ?? usadas[0] ?? 0
  const zoom = escolhido ?? ajuste

  // zoom inicial que cabe na tela, sem esconder os códigos
  useEffect(() => {
    const el = placa.current!
    const medir = () => {
      if (el.clientWidth) setAjuste(Math.min(24, Math.max(18, Math.floor((el.clientWidth - MARGEM - 28) / largura))))
    }
    const o = new ResizeObserver(medir)
    o.observe(el)
    return () => o.disconnect()
  }, [largura])

  useEffect(() => {
    const c = tela.current!
    const w = MARGEM + largura * zoom + 2, h = MARGEM + altura * zoom + 2
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(16e6 / (w * h)))
    c.width = w * k
    c.height = h * k
    c.style.width = `${w}px`
    c.style.height = `${h}px`
    const x = c.getContext('2d')!
    x.scale(k, k)
    desenharMolde(x, { largura, altura, celulas }, zoom, codigos, destaque)
  }, [largura, altura, celulas, zoom, codigos, destaque])

  function usar(e: PointerEvent) {
    const r = tela.current!.getBoundingClientRect()
    const i = Math.floor((e.clientX - r.left - MARGEM) / zoom), j = Math.floor((e.clientY - r.top - MARGEM) / zoom)
    if (i < 0 || j < 0 || i >= largura || j >= altura) return
    const k = j * largura + i
    if (ferramenta === 'Ver') setInfo(`Coluna ${i + 1}, linha ${j + 1}: ${celulas[k] < 0 ? 'vazio' : rotulo(celulas[k])}`)
    else {
      const nova = ferramenta === 'Apagar' ? -1 : corPincel
      if (celulas[k] === nova) return
      aoEditar(k, nova, traco.current)
      traco.current = true
    }
  }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const campo = e.target instanceof HTMLElement && e.target.closest('input, textarea, select')
      // offsetParent é nulo quando a calculadora está escondida em outra aba
      if (!campo && tela.current?.offsetParent && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); aoDesfazer() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aoDesfazer])

  const pinos = passo ?? Number(bead)
  const salvarPNG = () => { ganhar('baixar'); void paraPNG(folhaPNG({ largura, altura, celulas }, bead)).then(blob => baixar('molde-beads.png', blob)).then(m => m && setInfo(m)) }
  const salvarPDF = () => { ganhar('baixar'); void baixar('molde-tamanho-real.pdf', new Blob([gerarPDF({ largura, altura, celulas }, bead, pinos)], { type: 'application/pdf' })).then(m => m && setInfo(m)) }

  const opcao = (i: number) => <option key={i} value={i}>{rotulo(i)}</option>

  return (
    <>
      <div className="linha">
        {(['Ver', 'Pintar', 'Apagar'] as const).map(f => <button key={f} aria-pressed={ferramenta === f} onClick={() => setFerramenta(f)}>{f}</button>)}
        <button disabled={!podeDesfazer} onClick={aoDesfazer}>Desfazer</button>
        <select aria-label="Cor do pincel" value={corPincel} onChange={e => setPincel(Number(e.target.value))}>
          <optgroup label="No molde">{usadas.map(opcao)}</optgroup>
          <optgroup label="Tabela completa">{CORES.map((_, i) => opcao(i))}</optgroup>
        </select>
        <label className="check"><input type="checkbox" checked={codigos} onChange={e => setCodigos(e.target.checked)} /> Códigos</label>
        <label className="check">Zoom <input type="range" min={8} max={40} value={zoom} onChange={e => setZoom(Number(e.target.value))} /></label>
      </div>
      <div className="placa" ref={placa}>
        <canvas ref={tela} style={{ touchAction: ferramenta === 'Ver' ? 'pan-x pan-y' : 'none' }}
          onPointerDown={e => { apertado.current = true; traco.current = false; usar(e) }}
          onPointerMove={e => apertado.current && ferramenta !== 'Ver' && usar(e)}
          onPointerUp={() => (apertado.current = false)} onPointerLeave={() => (apertado.current = false)} />
      </div>
      <p className="mut">{info}</p>
      <div className="linha">
        <button className="pri" onClick={salvarPNG}>Baixar molde (PNG)</button>
        <button onClick={salvarPDF}>PDF em tamanho real</button>
        <label>Distância entre pinos (mm)
          <input type="number" step={0.05} min={2} max={6} value={pinos} onChange={e => setPasso(Number(e.target.value) || null)} />
        </label>
      </div>
    </>
  )
}
