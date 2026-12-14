import { useEffect, useRef, useState } from 'react'
import { CORES, contarCores, rotulo, textoClaro } from '../lib/cores'
import { acharMontagem, guardarMontagem, marcarCor, progresso, type Montagem as TMontagem } from '../lib/montagem'
import { dividirPlacas } from '../lib/placas'
import type { Bead } from '../lib/preco'
import { useLocal } from '../useLocal'
import BaixaEstoque from './BaixaEstoque'
import BotaoConfirmar from './BotaoConfirmar'
import { ganhar } from '../jogo'

interface Props {
  largura: number
  altura: number
  celulas: number[]
  bead: Bead
  placaInicial?: number
  logado: boolean
  fechar: () => void
}

/** Tela cheia: uma placa e uma cor por vez, marcando o que já foi colocado. */
export default function Montagem({ largura, altura, celulas, bead, placaInicial = 0, logado, fechar }: Props) {
  const placas = dividirPlacas(largura, altura, celulas, bead)
  const [guardadas, setGuardadas] = useLocal<TMontagem[]>('hama:montagens', [])
  const [feitos, setFeitos] = useState(() => acharMontagem(guardadas, largura, altura, celulas))
  const [n, setN] = useState(Math.min(placaInicial, Math.max(0, placas.length - 1)))
  const [escolhida, setCor] = useState<number | null>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const [lado, setLado] = useState(22)

  const p = placas[n]
  const cores = p ? contarCores(p.celulas).map(([c]) => c) : []
  const falta = (c: number) => p.indices.filter(i => celulas[i] === c && !feitos.has(i)).length
  const cor = escolhida !== null && cores.includes(escolhida) ? escolhida : cores.find(c => falta(c) > 0) ?? cores[0]
  const total = progresso(celulas, feitos)

  function mudar(novo: Set<number>) {
    setFeitos(novo)
    setGuardadas(guardarMontagem(guardadas, largura, altura, celulas, novo))
  }

  // não deixa a tela do celular apagar durante a montagem
  useEffect(() => {
    let trava: { release(): Promise<void> } | undefined
    const nav = navigator as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }
    nav.wakeLock?.request('screen').then(t => (trava = t), () => {})
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => { void trava?.release(); window.removeEventListener('keydown', tecla); document.body.style.overflow = '' }
  }, [fechar])

  useEffect(() => { if (total.total > 0 && total.feitos === total.total) ganhar('montagem-fim') }, [total.feitos, total.total])

  useEffect(() => {
    const el = area.current
    if (!el || !p) return
    const o = new ResizeObserver(() => setLado(Math.max(18, Math.min(40, Math.floor((el.clientWidth - 8) / p.largura)))))
    o.observe(el)
    return () => o.disconnect()
  }, [p?.largura])

  useEffect(() => {
    const c = tela.current
    if (!c || !p) return
    const k = Math.min(window.devicePixelRatio || 1, 2), w = p.largura * lado, h = p.altura * lado
    c.width = w * k
    c.height = h * k
    c.style.width = `${w}px`
    c.style.height = `${h}px`
    const x = c.getContext('2d')!
    x.scale(k, k)
    x.fillStyle = '#fff'
    x.fillRect(0, 0, w, h)
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    p.indices.forEach((indice, pos) => {
      const v = celulas[indice], px = (pos % p.largura) * lado, py = Math.floor(pos / p.largura) * lado
      x.strokeStyle = '#d9d6ee'
      x.strokeRect(px, py, lado, lado)
      if (v < 0) return
      const pronto = feitos.has(indice), agora = v === cor
      x.globalAlpha = agora || pronto ? 1 : 0.18
      x.fillStyle = CORES[v].hex
      x.beginPath()
      x.arc(px + lado / 2, py + lado / 2, lado * 0.45, 0, 7)
      x.fill()
      x.strokeStyle = 'rgba(0,0,0,.35)'
      x.stroke()
      x.fillStyle = textoClaro(v) ? '#fff' : '#000'
      x.font = `bold ${lado * (pronto ? 0.55 : 0.36)}px sans-serif`
      if (agora || pronto) x.fillText(pronto ? '✓' : CORES[v].codigo, px + lado / 2, py + lado / 2 + 1)
      x.globalAlpha = 1
    })
  })

  if (!p) return null

  function tocar(e: React.MouseEvent) {
    const r = tela.current!.getBoundingClientRect()
    const i = Math.floor((e.clientX - r.left) / lado), j = Math.floor((e.clientY - r.top) / lado)
    const indice = p.indices[j * p.largura + i]
    if (i < 0 || i >= p.largura || indice === undefined || celulas[indice] < 0) return
    const novo = new Set(feitos)
    if (!novo.delete(indice)) novo.add(indice)
    mudar(novo)
  }

  const posicao = cores.indexOf(cor)
  const ir = (d: number) => setCor(cores[(posicao + d + cores.length) % cores.length])

  return (
    <div className="montagem" role="dialog" aria-modal="true" aria-label="Modo montagem">
      <div className="montagem-topo">
        <b>Montagem · {total.feitos} de {total.total} beads</b>
        <button onClick={fechar}>Fechar</button>
      </div>
      <progress value={total.feitos} max={total.total} aria-label="Progresso da montagem" />
      {placas.length > 1 && (
        <div className="linha">
          {placas.map((x, i) => (
            <button key={i} aria-pressed={i === n} onClick={() => { setN(i); setCor(null) }}>
              Placa {i + 1}{x.indices.every(k => celulas[k] < 0 || feitos.has(k)) ? ' ✓' : ''}
            </button>
          ))}
        </div>
      )}
      <div className="montagem-cor">
        <button aria-label="Cor anterior" onClick={() => ir(-1)}>‹</button>
        <div><i className="bead" style={{ borderColor: CORES[cor].hex }} /><b>{rotulo(cor)}</b><br />
          <span className="mut" role="status">{falta(cor) ? `faltam ${falta(cor)} nesta placa` : 'cor completa nesta placa'} · cor {posicao + 1} de {cores.length}</span></div>
        <button aria-label="Próxima cor" onClick={() => ir(1)}>›</button>
      </div>
      <div className="montagem-area" ref={area}><canvas ref={tela} onClick={tocar} /></div>
      <div className="linha">
        <button className="pri" onClick={() => { const novo = marcarCor(feitos, celulas, p.indices, cor); mudar(novo); setCor(cores.find(c => p.indices.some(i => celulas[i] === c && !novo.has(i))) ?? cor) }}>Marcar esta cor como feita</button>
        <BotaoConfirmar texto="Recomeçar" aoConfirmar={() => mudar(new Set())} />
      </div>
      {total.feitos === total.total && (
        <div className="pilha">
          <b>Peça completa! Agora é só passar o ferro.</b>
          {logado && <BaixaEstoque celulas={celulas} bead={bead} />}
        </div>
      )}
    </div>
  )
}
