export default function ImagemSalva({ imagem, titulo }: { imagem: string; titulo: string }) {
  return <img className="foto" src={imagem} alt={`Imagem original de ${titulo}`} />
}
