import { useEffect, useRef, useState, type PointerEvent } from 'react'

export interface Recorte { x: number; y: number; w: number; h: number }

interface Props {
  imagem: HTMLImageElement | HTMLCanvasElement | null
  recorte: Recorte | null
  aoEscolher: (arquivo: File) => void
  aoRecortar: (r: Recorte | null) => void
}

/** Escolher, arrastar ou colar a imagem, e recortar arrastando sobre ela. */
export default function UploadImagem({ imagem, recorte, aoEscolher, aoRecortar }: Props) {
  const arquivo = useRef<HTMLInputElement>(null)
  const tela = useRef<HTMLCanvasElement>(null)
  const [inicio, setInicio] = useState<[number, number] | null>(null)
  const [caixa, setCaixa] = useState<Recorte | null>(null)

  const receber = (f?: File | null) => { if (f?.type.startsWith('image/')) aoEscolher(f) }

  useEffect(() => {
    // há duas telas com upload: só a que está visível recebe o Ctrl+V
    const colar = (e: ClipboardEvent) => { if (arquivo.current?.parentElement?.offsetParent) receber(e.clipboardData?.files[0]) }
    window.addEventListener('paste', colar)
    return () => window.removeEventListener('paste', colar)
  })

  useEffect(() => {
    const c = tela.current
    if (!c || !imagem) return
    const k = Math.min(1, 266 / imagem.width, 220 / imagem.height)
    c.width = Math.max(1, Math.round(imagem.width * k))
    c.height = Math.max(1, Math.round(imagem.height * k))
    const x = c.getContext('2d')!
    x.drawImage(imagem, 0, 0, c.width, c.height)
    const r = caixa ?? recorte
    if (r) { x.strokeStyle = '#ef476f'; x.lineWidth = 3; x.strokeRect(r.x * k, r.y * k, r.w * k, r.h * k) }
  }, [imagem, recorte, caixa])

  const ponto = (e: PointerEvent): [number, number] => {
    const r = tela.current!.getBoundingClientRect()
    const entre = (v: number, max: number) => Math.min(max, Math.max(0, v))
    return [entre(((e.clientX - r.left) / r.width) * imagem!.width, imagem!.width), entre(((e.clientY - r.top) / r.height) * imagem!.height, imagem!.height)]
  }

  const soltar = () => {
    if (caixa && imagem && caixa.w > imagem.width * 0.05 && caixa.h > imagem.height * 0.05) aoRecortar(caixa)
    setInicio(null)
    setCaixa(null)
  }

  return (
    <>
      <button className="upload" onClick={() => arquivo.current?.click()} onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); receber(e.dataTransfer.files[0]) }}>
        <b>Escolher imagem</b><span className="mut">toque, arraste ou cole (Ctrl+V)</span>
      </button>
      <input ref={arquivo} type="file" accept="image/*" hidden onChange={e => { receber(e.target.files?.[0]); e.target.value = '' }} />
      {imagem && (
        <>
          <canvas ref={tela} className="original"
            onPointerDown={e => { setInicio(ponto(e)); e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerMove={e => {
              if (!inicio) return
              const [x, y] = ponto(e)
              setCaixa({ x: Math.min(x, inicio[0]), y: Math.min(y, inicio[1]), w: Math.abs(x - inicio[0]), h: Math.abs(y - inicio[1]) })
            }}
            onPointerUp={soltar} onPointerCancel={soltar} />
          <p className="mut">Arraste sobre a imagem para recortar só a peça.</p>
          {recorte && <button onClick={() => aoRecortar(null)}>Usar imagem inteira</button>}
        </>
      )}
    </>
  )
}
