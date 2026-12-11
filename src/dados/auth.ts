import { supabase } from './supabase'

/**
 * Entrar e cadastrar. Com Supabase é login de verdade.
 * Sem Supabase é um MODO DE EXPERIÊNCIA: as contas ficam só neste navegador e não protegem nada.
 */
export interface Usuario { id: string; email: string }
interface Conta extends Usuario { sal: string; hash: string }

const MUDOU = 'hama:sessao-mudou'
const ler = <T,>(k: string, padrao: T): T => {
  try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : padrao } catch { return padrao }
}
function gravar(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)) }
  catch { throw new Error('O navegador não deixou salvar (armazenamento cheio ou bloqueado).') }
}
const contas = () => ler<Conta[]>('hama:usuarios', [])

/** id de quem entrou no modo de experiência */
export const idLocal = () => ler<string | null>('hama:sessao', null)

async function embaralhar(sal: string, senha: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + senha))
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function abrirSessao(id: string | null) {
  gravar('hama:sessao', id)
  window.dispatchEvent(new Event(MUDOU))
}

/** Chama `aviso` agora e a cada entrada ou saída. Devolve a função que cancela. */
export function observarUsuario(aviso: (u: Usuario | null, recuperando: boolean) => void): () => void {
  if (supabase) {
    const para = (u?: { id: string; email?: string } | null) => (u ? { id: u.id, email: u.email ?? '' } : null)
    const { data } = supabase.auth.onAuthStateChange((evento, s) => aviso(para(s?.user), evento === 'PASSWORD_RECOVERY'))
    return () => data.subscription.unsubscribe()
  }
  const emitir = () => {
    const c = contas().find(x => x.id === idLocal())
    aviso(c ? { id: c.id, email: c.email } : null, false)
  }
  emitir()
  window.addEventListener(MUDOU, emitir)
  return () => window.removeEventListener(MUDOU, emitir)
}

/** Devolve uma mensagem quando ainda falta um passo (confirmar o e-mail). */
export async function cadastrar(email: string, senha: string): Promise<string> {
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: window.location.origin } })
    if (error) throw new Error(error.message)
    return data.session ? '' : 'Quase lá: abra o link que enviamos para o seu e-mail.'
  }
  const todas = contas()
  const e = email.trim().toLowerCase()
  if (todas.some(c => c.email === e)) throw new Error('Esse e-mail já tem cadastro. Use “Entrar”.')
  const sal = crypto.randomUUID()
  const conta = { id: crypto.randomUUID(), email: e, sal, hash: await embaralhar(sal, senha) }
  // a primeira conta herda o que foi salvo antes de existir login
  if (!todas.length) {
    for (const t of ['pecas', 'estoque', 'perfil', 'pontos']) {
      const antigo = localStorage.getItem(`hama:${t}`)
      if (antigo) { localStorage.setItem(`hama:${conta.id}:${t}`, antigo); localStorage.removeItem(`hama:${t}`) }
    }
    const galeria = ler<{ user_id: string }[]>('hama:galeria', [])
    gravar('hama:galeria', galeria.map(p => (p.user_id === 'local' ? { ...p, user_id: conta.id } : p)))
  }
  gravar('hama:usuarios', [...todas, conta])
  abrirSessao(conta.id)
  return ''
}

export async function entrar(email: string, senha: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message)
    return
  }
  const conta = contas().find(c => c.email === email.trim().toLowerCase())
  if (!conta || conta.hash !== (await embaralhar(conta.sal, senha))) throw new Error('E-mail ou senha incorretos.')
  abrirSessao(conta.id)
}

/** Leva a pessoa até o Google e volta logada. Cadastro e login são o mesmo botão. */
export async function entrarComGoogle(): Promise<void> {
  if (!supabase) throw new Error('O Google só funciona depois de ligar o Supabase (veja o README). Aqui, use e-mail e senha de experiência.')
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
  if (error) throw new Error(error.message)
}

/** Mensagem que o Supabase devolve no endereço quando o login externo falha. */
export function erroDoRetorno(): string {
  const dados = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
  return dados.get('error') ? 'Não foi possível entrar com o Google. Tente de novo.' : ''
}

export async function sair(): Promise<void> {
  if (supabase) { await supabase.auth.signOut(); return }
  abrirSessao(null)
}

export async function pedirNovaSenha(email: string): Promise<void> {
  const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
  if (error) throw new Error(error.message)
}

export async function trocarSenha(senha: string): Promise<void> {
  const { error } = await supabase!.auth.updateUser({ password: senha })
  if (error) throw new Error(error.message)
}

/** Apaga a conta de experiência e tudo que é dela. */
export function apagarContaLocal() {
  const id = idLocal()
  if (!id) return
  for (const t of ['pecas', 'estoque', 'perfil', 'pontos']) localStorage.removeItem(`hama:${id}:${t}`)
  gravar('hama:galeria', ler<{ user_id: string }[]>('hama:galeria', []).filter(p => p.user_id !== id))
  gravar('hama:usuarios', contas().filter(c => c.id !== id))
  abrirSessao(null)
}
