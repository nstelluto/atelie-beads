import { useEffect, useRef } from 'react'

const PASSOS = [
  ['Envie', 'Escolha uma imagem, cole com Ctrl+V ou toque num dos exemplos. Na aba Foto, uma foto vira molde.'],
  ['Ajuste', 'Mude o tamanho, o tipo de bead e as cores. Toque num quadradinho do molde para pintar de outra cor.'],
  ['Baixe', 'Baixe o molde em PNG, ou o PDF em tamanho real, e veja quantos beads de cada cor você vai precisar.'],
  ['Monte', 'Abra o Modo montagem: uma cor por vez, placa por placa. Siga a missão para não se perder.'],
]
const CHAVE = 'hama:tutorial-visto'

/** Passo a passo curto. Abre sozinho na primeira visita e pelo botão "Como funciona". */
export default function Tutorial({ pedido }: { pedido: number }) {
  const janela = useRef<HTMLDialogElement>(null)
  const abrir = () => { try { janela.current?.showModal() } catch { /* já aberta */ } }
  useEffect(() => {
    let visto = false
    try { visto = !!localStorage.getItem(CHAVE) } catch { /* sem armazenamento */ }
    if (!visto) abrir()
  }, [])
  useEffect(() => { if (pedido) abrir() }, [pedido])
  const fechar = () => { try { localStorage.setItem(CHAVE, '1') } catch { /* ok */ } janela.current?.close() }

  return (
    <dialog ref={janela} className="tutorial" aria-labelledby="tut-t" onClose={fechar}>
      <h2 id="tut-t">Como funciona</h2>
      <ol>
        {PASSOS.map(([t, d], i) => <li key={t}><b className="num">{i + 1}</b><span><b>{t}.</b> {d}</span></li>)}
      </ol>
      <button className="pri" onClick={fechar}>Entendi, vamos lá!</button>
    </dialog>
  )
}
