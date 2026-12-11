import { useEffect, useState } from 'react'
import { observarConvite } from '../instalar'
import { NOME_APP } from '../config'

export default function Rodape() {
  const [convite, setConvite] = useState<{ prompt(): Promise<unknown> } | null>(null)
  useEffect(() => observarConvite(setConvite), [])

  return (
    <footer>
      <details className="card">
        <summary>Instalar no celular</summary>
        <div className="texto-legal">
          {convite && <button className="pri" onClick={() => void convite.prompt()}>Instalar {NOME_APP}</button>}
          <p><b>Android (Chrome):</b> abra o menu ⋮ e toque em “Instalar app” ou “Adicionar à tela inicial”.</p>
          <p><b>iPhone (Safari):</b> toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>
          <p className="mut">Funciona com o app publicado num endereço próprio (https), não nesta prévia nem em arquivo no computador.</p>
        </div>
      </details>

      <details className="card">
        <summary>Termos de uso (rascunho)</summary>
        <div className="texto-legal">
          <p className="falta">Rascunho: preencha os [colchetes] e revise com um profissional antes de convidar outras pessoas.</p>
          <h3>O serviço</h3>
          <p>{NOME_APP}, mantido por [nome ou empresa], ajuda a criar moldes de beads, calcular materiais e preços e compartilhar moldes. Cores, medidas e preços são estimativas.</p>
          <h3>Sua conta e o que você publica</h3>
          <p>Cuide da sua senha. Você continua dona do que criou. Publique só o que tem direito de publicar: não envie personagens, logos ou desenhos de outras pessoas sem autorização, nem conteúdo ofensivo ou ilegal.</p>
          <h3>Pontos</h3>
          <p>Cada foto nova transformada em molde usa 1 ponto; contas novas ganham 4. [Regras de compra, validade e reembolso.]</p>
          <h3>Moderação</h3>
          <p>Publicações denunciadas podem ser ocultadas ou apagadas, e contas que descumprirem estes termos podem ser encerradas. Pedidos de remoção: [e-mail de contato].</p>
          <h3>Mudanças</h3>
          <p>Avisaremos sobre mudanças importantes. Última atualização: [data].</p>
        </div>
      </details>

      <details className="card">
        <summary>Política de privacidade (rascunho)</summary>
        <div className="texto-legal">
          <p className="falta">Rascunho: preencha os [colchetes] e revise com um profissional (LGPD).</p>
          <h3>Dados que guardamos</h3>
          <p>E-mail e dados de acesso (ou os dados básicos da conta Google), nome de exibição e descrição, peças, imagens enviadas, estoque, publicações, denúncias, saldo de pontos, compras e um código que identifica as fotos em que você já usou ponto.</p>
          <p>Na aba Foto, a separação do fundo é feita no seu aparelho; a foto não é enviada para essa etapa.</p>
          <h3>Para que usamos</h3>
          <p>Para você entrar na conta, guardar seu trabalho e mostrar na galeria o que você escolher publicar. Não vendemos dados.</p>
          <h3>Onde ficam e quem vê</h3>
          <p>No serviço Supabase [região do projeto] e na hospedagem [nome]. Sem publicar, só você vê suas peças pelo app. Na galeria aparecem o molde, o nome de exibição e, se você marcar, a imagem original. Quem administra o serviço tem acesso técnico aos dados.</p>
          <h3>Seus direitos</h3>
          <p>Você pode corrigir o perfil e excluir a conta na aba Perfil. Para pedir cópia ou tirar dúvidas: [e-mail de contato].</p>
        </div>
      </details>
      <p className="mut">Cores MARD 221: dados de <a href="https://makebead.com/" target="_blank" rel="noreferrer">MakeBead</a> (CC BY 4.0). São aproximadas: confira com os seus beads.</p>
    </footer>
  )
}
