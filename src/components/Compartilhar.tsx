import { useRef, useState } from 'react'
import { baixar, paraPNG } from '../lib/baixar'
import { desenharPostagem } from '../lib/cartao'
import type { Molde } from '../lib/imagem'
import { cm, numero, type Bead } from '../lib/preco'

/** Gera uma imagem quadrada do molde, com a marca da Toca Pixel, para postar. */
export default function Compartilhar({ molde, bead, nome }: { molde: Pick<Molde, 'largura' | 'altura' | 'celulas'>; bead: Bead; nome: string }) {
  const tela = useRef<HTMLCanvasElement>(null)
  const [aviso, setAviso] = useState('')

  async function enviar() {
    const c = tela.current!
    desenharPostagem(c, molde, nome.trim() || 'Meu molde de beads', `${numero(cm(molde.largura, bead))} × ${numero(cm(molde.altura, bead))} cm`)
    const blob = await new Promise<Blob | null>(ok => c.toBlob(ok, 'image/png'))
    const arquivo = blob && new File([blob], 'meu-molde.png', { type: 'image/png' })
    try {
      if (arquivo && navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], text: 'Meu molde feito no Ateliê de Beads, da Toca Pixel' }); return }
    } catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return }
    setAviso(await paraPNG(c).then(b => baixar('meu-molde.png', b)))
  }

  return (
    <>
      <button onClick={() => void enviar()}>Compartilhar imagem do molde</button>
      <canvas ref={tela} hidden />
      <span className="mut" role="status">{aviso}</span>
    </>
  )
}
