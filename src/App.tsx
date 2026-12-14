import { useEffect, useState } from 'react'
import CriarNome from './components/CriarNome'
import Entrar from './components/Entrar'
import Rodape from './components/Rodape'
import tocaLogo from './assets/toca-logo.png?inline'
import Avisos from './components/Avisos'
import Hud from './components/Hud'
import Missao from './components/Missao'
import { FOTO_SEM_LOGIN, LOJA_NOME, LOJA_URL, NOME_APP } from './config'
import { erroDoRetorno, observarUsuario, sair, type Usuario } from './dados/auth'
import { DEMONSTRACAO } from './dados/pontos'
import type { Peca } from './dados/tipos'
import Calculadora from './paginas/Calculadora'
import Estoque from './paginas/Estoque'
import Foto from './paginas/Foto'
import Galeria from './paginas/Galeria'
import MinhasPecas from './paginas/MinhasPecas'
import Perfil from './paginas/Perfil'

const FAIXA = ['Beads 2,6 mm', 'Beads 5 mm', 'Foto em molde', 'Modo montagem', 'PDF em tamanho real', 'Cores MARD 221', 'Preço de venda']
const BOLINHAS = [
  { '--s': '34px', '--x': '8%', '--y': '14%', '--c': '#ffd166' },
  { '--s': '22px', '--x': '20%', '--y': '58%', '--c': '#ef476f', '--d': '-1.2s' },
  { '--s': '46px', '--x': '34%', '--y': '20%', '--c': '#4cc9f0', '--d': '-2.5s' },
  { '--s': '26px', '--x': '4%', '--y': '70%', '--c': '#5fd35a', '--d': '-3.3s' },
  { '--s': '30px', '--x': '46%', '--y': '66%', '--c': '#b88cf0', '--d': '-.6s' },
] as unknown as React.CSSProperties[]

type Aba = 'Calcular' | 'Foto' | 'Galeria' | 'Minhas peças' | 'Estoque' | 'Perfil' | 'Entrar'

export default function App() {
  // se o Google voltou com erro, abre direto a tela de entrar
  const [aba, setAba] = useState<Aba>(() => (erroDoRetorno() ? 'Entrar' : 'Calcular'))
  const [aberta, setAberta] = useState<Peca | null>(null)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [recuperando, setRecuperando] = useState(false)
  const [saidas, setSaidas] = useState(0)

  useEffect(() => {
    let anterior: string | null = null
    return observarUsuario((u, recupera) => {
      // ao sair, limpa a calculadora para não deixar nada da conta na tela
      if (anterior && !u) { setSaidas(s => s + 1); setAberta(null); setAba('Calcular') }
      if (!anterior && u) setAba(a => (a === 'Entrar' ? 'Minhas peças' : a))
      if (recupera) { setRecuperando(true); setAba('Entrar') }
      anterior = u?.id ?? null
      setUsuario(u)
    })
  }, [])

  const fotoLivre = FOTO_SEM_LOGIN && DEMONSTRACAO && !usuario
  const abas: Aba[] = usuario ? ['Calcular', 'Foto', 'Galeria', 'Minhas peças', 'Estoque', 'Perfil'] : fotoLivre ? ['Calcular', 'Foto', 'Galeria', 'Entrar'] : ['Calcular', 'Galeria', 'Entrar']
  const abrir = (p: Peca) => { setAberta({ ...p }); ir('Calcular') }
  const ir = (a: Aba) => { setAba(a); window.scrollTo(0, 0) }

  return (
    <>
      <header className="barra">
        <div className="dentro">
          <div className="marca">
            <img src={tocaLogo} alt={`Logo ${LOJA_NOME}`} width={44} height={44} />
            <span>{NOME_APP}<small>por {LOJA_NOME}</small></span>
          </div>
          <Hud />
          <a className="loja" href={LOJA_URL} target="_blank" rel="noopener">Loja <span aria-hidden>↗</span><span className="so-tela-grande"> {LOJA_NOME}</span></a>
          <nav>
            {abas.map(a => <button key={a} aria-pressed={aba === a} onClick={() => ir(a)}>{a}</button>)}
          </nav>
        </div>
      </header>

      <section className="abertura">
        {BOLINHAS.map((b, i) => <i key={i} className="flut" aria-hidden style={b} />)}
        <div>
          <h1>Seu molde, quadradinho por quadradinho.</h1>
          <p>{usuario?.email ?? 'Calcule beads, preço e tamanho da peça, transforme fotos em molde e monte do seu jeito. Entre para salvar suas peças.'}</p>
          <div className="botoes">
            <a className="btn" href="#missao" onClick={() => { setAba('Calcular'); window.scrollTo({ top: 0 }) }}>Começar a missão</a>
            <a className="btn alt" href={LOJA_URL} target="_blank" rel="noopener">Visitar a loja {LOJA_NOME} ↗</a>
          </div>
        </div>
      </section>

      <div className="faixa" aria-hidden>
        <div className="rolando">
          {[0, 1].map(k => FAIXA.map(t => <span key={`${k}-${t}`}>{t}</span>))}
        </div>
      </div>

    <main>

      {/* a calculadora fica montada para não perder a imagem ao trocar de aba */}
      <div hidden={aba !== 'Calcular'} className="pilha">
        <Missao />
        <CriarNome key={`nome-${saidas}`} abrir={abrir} />
        <Calculadora key={saidas} aberta={aberta} logado={!!usuario} pedirLogin={() => ir('Entrar')} />
      </div>
      {aba === 'Galeria' && <Galeria logado={!!usuario} usar={abrir} />}
      {aba === 'Entrar' && (!usuario || recuperando) && <Entrar recuperando={recuperando} aoTrocarSenha={() => { setRecuperando(false); setAba('Minhas peças') }} />}
      {/* também fica montada: não perde a foto ao trocar de aba */}
      {(usuario || fotoLivre) && <div hidden={aba !== 'Foto'}><Foto key={usuario?.id ?? 'teste'} teste={!usuario} abrir={abrir} /></div>}
      {usuario && (
        <>
          {aba === 'Minhas peças' && <MinhasPecas abrir={abrir} />}
          {aba === 'Estoque' && <Estoque />}
          {aba === 'Perfil' && (
            <div className="pilha">
              <Perfil />
              <button onClick={() => void sair()}>Sair da conta</button>
            </div>
          )}
        </>
      )}
      <Rodape />
    </main>
    <Avisos />
    </>
  )
}
