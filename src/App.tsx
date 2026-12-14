import { useState } from 'react'
import CriarNome from './components/CriarNome'
import Rodape from './components/Rodape'
import tocaLogo from './assets/toca-logo.png?inline'
import Avisos from './components/Avisos'
import Hud from './components/Hud'
import Missao from './components/Missao'
import Tutorial from './components/Tutorial'
import { LOJA_NOME, LOJA_URL, NOME_APP } from './config'
import type { Peca } from './dados/tipos'
import Calculadora from './paginas/Calculadora'
import Estoque from './paginas/Estoque'
import Foto from './paginas/Foto'
import MinhasPecas from './paginas/MinhasPecas'

const FAIXA = ['Beads 2,6 mm', 'Beads 5 mm', 'Foto em molde', 'Modo montagem', 'PDF em tamanho real', 'Cores MARD 221', 'Preço de venda']
const BOLINHAS = [
  { '--s': '34px', '--x': '8%', '--y': '14%', '--c': '#ffd166' },
  { '--s': '22px', '--x': '20%', '--y': '58%', '--c': '#ef476f', '--d': '-1.2s' },
  { '--s': '46px', '--x': '34%', '--y': '20%', '--c': '#4cc9f0', '--d': '-2.5s' },
  { '--s': '26px', '--x': '4%', '--y': '70%', '--c': '#5fd35a', '--d': '-3.3s' },
  { '--s': '30px', '--x': '46%', '--y': '66%', '--c': '#b88cf0', '--d': '-.6s' },
] as unknown as React.CSSProperties[]

type Aba = 'Calcular' | 'Foto' | 'Minhas peças' | 'Estoque'
const ABAS: Aba[] = ['Calcular', 'Foto', 'Minhas peças', 'Estoque']

export default function App() {
  const [aba, setAba] = useState<Aba>('Calcular')
  const [aberta, setAberta] = useState<Peca | null>(null)
  const [ajuda, setAjuda] = useState(0)

  const ir = (a: Aba) => { setAba(a); window.scrollTo(0, 0) }
  const abrir = (p: Peca) => { setAberta({ ...p }); ir('Calcular') }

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
            {ABAS.map(a => <button key={a} aria-pressed={aba === a} onClick={() => ir(a)}>{a}</button>)}
          </nav>
        </div>
      </header>

      <section className="abertura">
        {BOLINHAS.map((b, i) => <i key={i} className="flut" aria-hidden style={b} />)}
        <div>
          <h1>Seu molde, quadradinho por quadradinho.</h1>
          <p>Calcule beads, preço e tamanho da peça, transforme fotos em molde e monte do seu jeito. Grátis, sem cadastro.</p>
          <div className="botoes">
            <a className="btn" href="#missao" onClick={() => { setAba('Calcular'); window.scrollTo({ top: 0 }) }}>Começar a missão</a>
            <button className="btn alt" onClick={() => setAjuda(n => n + 1)}>Como funciona</button>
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
        <CriarNome abrir={abrir} />
        <Calculadora aberta={aberta} />
      </div>
      {/* também fica montada: não perde a foto ao trocar de aba */}
      <div hidden={aba !== 'Foto'}><Foto abrir={abrir} /></div>
      {aba === 'Minhas peças' && <MinhasPecas abrir={abrir} />}
      {aba === 'Estoque' && <Estoque />}
      <Rodape />
    </main>
    <Avisos />
    <Tutorial pedido={ajuda} />
    </>
  )
}
