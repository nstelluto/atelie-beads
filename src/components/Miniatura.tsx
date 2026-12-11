import { useEffect, useRef } from 'react'
import { CORES } from '../lib/cores'

/** Desenha o molde pequeno: um pixel por bead. */
export default function Miniatura({ largura, altura, celulas }: { largura: number; altura: number; celulas: number[] }) {
  const tela = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = tela.current!
    c.width = largura
    c.height = altura
    const x = c.getContext('2d')!
    celulas.forEach((v, i) => {
      const cor = CORES[v]
      if (!cor) return
      x.fillStyle = cor.hex
      x.fillRect(i % largura, Math.floor(i / largura), 1, 1)
    })
  }, [largura, altura, celulas])
  return <canvas ref={tela} className="miniatura" />
}
