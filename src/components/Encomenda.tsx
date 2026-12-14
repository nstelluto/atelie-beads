import { useState } from 'react'
import { LOJA_DM, LOJA_NOME } from '../config'
import { mensagemEncomenda, type DadosEncomenda } from '../lib/encomenda'

/** Para quem não quer montar: leva o molde para a conversa com a loja. */
export default function Encomenda({ dados }: { dados: DadosEncomenda }) {
  const [aviso, setAviso] = useState('')

  async function pedir() {
    const texto = mensagemEncomenda(dados)
    try { await navigator.clipboard.writeText(texto); setAviso('Mensagem copiada! Cole na conversa e mande a imagem junto.') }
    catch { setAviso('Abri a conversa. Conte o nome, o tamanho e mande a imagem.') }
    window.open(LOJA_DM, '_blank', 'noopener')
  }

  return (
    <section className="card pilha encomenda" id="encomenda">
      <h2>Não quer montar? A {LOJA_NOME} faz para você</h2>
      <p className="mut">Peça sob encomenda: a gente monta este molde, bead por bead, e envia pronto. Toque no botão: a mensagem com o tamanho e a quantidade de beads é copiada e a conversa da loja se abre no Instagram. É só colar e mandar a imagem.</p>
      <div className="linha">
        <button className="pri" onClick={() => void pedir()}>Quero esta peça na {LOJA_NOME}</button>
        <span className="mut" role="status">{aviso}</span>
      </div>
    </section>
  )
}
