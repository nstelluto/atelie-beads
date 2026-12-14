import { ganhar } from '../jogo'
import { useEffect, useRef, useState } from 'react'
import { baixar, paraPNG } from '../lib/baixar'
import { desenharCartao } from '../lib/cartao'
import type { Molde } from '../lib/imagem'
import { cm, numero, reais, type Bead } from '../lib/preco'
import { useLocal } from '../useLocal'

interface Props { molde: Pick<Molde, 'largura' | 'altura' | 'celulas'>; bead: Bead; nome: string; preco: number }

export default function CartaoVenda({ molde, bead, nome, preco }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const [aberto, setAberto] = useState(false)
  const [titulo, setTitulo] = useState('')
  const [valor, setValor] = useState('')
  const [contato, setContato] = useLocal('hama:contato', '')
  const [foto, setFoto] = useState<HTMLImageElement | null>(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (!aberto) return
    desenharCartao(tela.current!, molde, {
      nome: titulo || nome || 'Peça de beads',
      tamanho: `${numero(cm(molde.largura, bead))} × ${numero(cm(molde.altura, bead))} cm · feito à mão`,
      preco: valor || reais(preco),
      contato,
      foto,
    })
  })

  function escolher(arquivo?: File) {
    if (!arquivo) return
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); setFoto(img); setAviso('') }
    img.onerror = () => setAviso('Não consegui abrir essa foto. Tente PNG ou JPG.')
    img.src = url
  }

  return (
    <details className="card" onToggle={e => setAberto(e.currentTarget.open)}>
      <summary>Cartão de venda para a cliente</summary>
      <div className="cartao">
        <div className="pilha">
          <label>Nome<input value={titulo} placeholder={nome || 'Peça de beads'} onChange={e => setTitulo(e.target.value)} /></label>
          <label>Preço<input value={valor} placeholder={reais(preco)} onChange={e => setValor(e.target.value)} /></label>
          <label>Seu contato<input value={contato} placeholder="@seuperfil ou WhatsApp" onChange={e => setContato(e.target.value)} /></label>
          <label>Foto da peça pronta (opcional)<input type="file" accept="image/*" onChange={e => escolher(e.target.files?.[0])} /></label>
          {foto && <button onClick={() => setFoto(null)}>Usar o desenho no lugar da foto</button>}
          <button className="pri" onClick={() => { ganhar('cartao'); void paraPNG(tela.current!).then(b => baixar('cartao-de-venda.png', b)).then(setAviso) }}>Baixar cartão</button>
          <span className="mut" role="status">{aviso}</span>
        </div>
        <canvas ref={tela} aria-label="Prévia do cartão de venda" />
      </div>
    </details>
  )
}
