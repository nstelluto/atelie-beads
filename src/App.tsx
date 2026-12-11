import { useEffect, useState } from 'react'
import CriarNome from './components/CriarNome'
import Entrar from './components/Entrar'
import Rodape from './components/Rodape'
import { FOTO_SEM_LOGIN, NOME_APP } from './config'
import { erroDoRetorno, observarUsuario, sair, type Usuario } from './dados/auth'
import { DEMONSTRACAO } from './dados/pontos'
import type { Peca } from './dados/tipos'
import Calculadora from './paginas/Calculadora'
import Estoque from './paginas/Estoque'
import Foto from './paginas/Foto'
import Galeria from './paginas/Galeria'
import MinhasPecas from './paginas/MinhasPecas'
import Perfil from './paginas/Perfil'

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
    <main>
      <header>
        <div className="logo" aria-hidden><i /><i /><i /><i /></div>
        <div className="titulo">
          <h1>{NOME_APP}</h1>
          <p className="mut">{usuario?.email ?? 'Entre para salvar peças e transformar fotos em molde.'}</p>
        </div>
        <nav>
          {abas.map(a => <button key={a} aria-pressed={aba === a} onClick={() => ir(a)}>{a}</button>)}
        </nav>
      </header>

      {/* a calculadora fica montada para não perder a imagem ao trocar de aba */}
      <div hidden={aba !== 'Calcular'} className="pilha">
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
  )
}
