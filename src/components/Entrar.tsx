import { useState, type FormEvent } from 'react'
import { cadastrar, entrar, entrarComGoogle, erroDoRetorno, pedirNovaSenha, trocarSenha } from '../dados/auth'
import { supabase } from '../dados/supabase'

export default function Entrar({ recuperando, aoTrocarSenha }: { recuperando: boolean; aoTrocarSenha: () => void }) {
  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [aviso, setAviso] = useState(erroDoRetorno)
  const [enviando, setEnviando] = useState(false)

  async function agir(acao: () => Promise<string | void>) {
    setEnviando(true)
    setAviso('')
    try { setAviso((await acao()) || '') }
    catch (e) { setAviso(e instanceof Error ? e.message : 'Algo deu errado.') }
    finally { setEnviando(false) }
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (recuperando) void agir(async () => { await trocarSenha(senha); aoTrocarSenha() })
    else void agir(() => (modo === 'entrar' ? entrar(email, senha) : cadastrar(email, senha)))
  }

  return (
    <form className="card pilha entrar" onSubmit={enviar}>
      {recuperando ? <h2>Criar nova senha</h2> : (
        <div className="alternar">
          {(['entrar', 'cadastrar'] as const).map(m => (
            <button type="button" key={m} aria-pressed={modo === m} onClick={() => { setModo(m); setAviso('') }}>{m === 'entrar' ? 'Entrar' : 'Criar conta'}</button>
          ))}
        </div>
      )}
      {!recuperando && (
        <>
          <button type="button" className="google" disabled={enviando} onClick={() => void agir(entrarComGoogle)}>
            {modo === 'entrar' ? 'Entrar com Google' : 'Cadastrar com Google'}
          </button>
          <p className="ou"><span>ou com e-mail</span></p>
        </>
      )}
      {!recuperando && <label>E-mail<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>}
      <label>Senha<input type="password" required minLength={8} autoComplete={modo === 'entrar' && !recuperando ? 'current-password' : 'new-password'}
        value={senha} onChange={e => setSenha(e.target.value)} /></label>
      <button className="pri" disabled={enviando}>{recuperando ? 'Salvar senha' : modo === 'entrar' ? 'Entrar' : 'Criar minha conta'}</button>
      {supabase && !recuperando && modo === 'entrar' && (
        <button type="button" disabled={!email || enviando}
          onClick={() => void agir(async () => { await pedirNovaSenha(email); return 'Enviamos o link para trocar a senha.' })}>Esqueci a senha</button>
      )}
      <p className="mut" role="status">{aviso}</p>
      {!supabase && <p className="mut">Modo de experiência: a conta fica só neste aparelho. Não use uma senha de verdade.</p>}
    </form>
  )
}
