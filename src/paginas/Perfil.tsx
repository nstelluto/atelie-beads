import { useEffect, useState, type FormEvent } from 'react'
import { excluirConta, lerPerfil, salvarPerfil } from '../dados/galeria'

export default function Perfil() {
  const [nome, setNome] = useState('')
  const [bio, setBio] = useState('')
  const [aviso, setAviso] = useState('')
  const [confirmacao, setConfirmacao] = useState('')

  const mensagem = (e: unknown) => setAviso(e instanceof Error ? e.message : 'Algo deu errado.')
  useEffect(() => { lerPerfil().then(p => { if (p) { setNome(p.nome); setBio(p.bio) } }, mensagem) }, [])

  async function guardar(e: FormEvent) {
    e.preventDefault()
    try {
      await salvarPerfil({ nome: nome.trim(), bio: bio.trim() })
      setAviso('Perfil salvo.')
    } catch (err) { mensagem(err) }
  }

  async function excluir() {
    try {
      await excluirConta()
    } catch (e) { mensagem(e) }
  }

  return (
    <div className="duas">
      <form className="card pilha" onSubmit={guardar}>
        <h2>Perfil</h2>
        <label>Nome de exibição (aparece na galeria)<input required minLength={2} maxLength={40} value={nome} onChange={e => setNome(e.target.value)} /></label>
        <label>Sobre você<input maxLength={200} value={bio} onChange={e => setBio(e.target.value)} /></label>
        <button className="pri">Salvar perfil</button>
        <p className="mut" role="status">{aviso}</p>
      </form>
      <section className="card pilha">
        <h2>Excluir minha conta</h2>
        <p className="mut">Apaga perfil, peças, imagens, publicações e estoque. Não dá para desfazer.</p>
        <label>Digite EXCLUIR para confirmar<input value={confirmacao} onChange={e => setConfirmacao(e.target.value)} /></label>
        <button disabled={confirmacao !== 'EXCLUIR'} onClick={() => void excluir()}>Excluir tudo</button>
      </section>
    </div>
  )
}
