import { useEffect, useState } from 'react'
import { urlImagem } from '../dados/imagens'

export default function ImagemSalva({ imagem, titulo }: { imagem: string; titulo: string }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let vivo = true
    void urlImagem(imagem).then(u => vivo && setUrl(u))
    return () => { vivo = false }
  }, [imagem])
  return url ? <img className="foto" src={url} alt={`Imagem original de ${titulo}`} /> : null
}
