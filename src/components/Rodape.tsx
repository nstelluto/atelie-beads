import { LOJA_NOME, LOJA_URL, NOME_APP } from '../config'

export default function Rodape() {
  return (
    <footer>
      <p className="mut">
        {NOME_APP} é grátis e não pede cadastro. Suas peças, seu estoque e suas fotos ficam só neste navegador:
        nada é enviado para fora. Se limpar os dados do navegador, eles somem.
      </p>
      <p className="mut">Cores cadastradas, medidas e preços são estimativas: confira com os seus beads.</p>
      <p className="mut">
        Feito por <a href={LOJA_URL} target="_blank" rel="noopener">{LOJA_NOME}</a>. Cores MARD 221: dados de{' '}
        <a href="https://makebead.com/" target="_blank" rel="noreferrer">MakeBead</a> (CC BY 4.0). São aproximadas.
      </p>
    </footer>
  )
}
