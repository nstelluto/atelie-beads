type Previa = { claude?: { use(n: string): Promise<{ save(a: { filename: string; data: Blob }): Promise<unknown> } | null> } }

/** Salva um arquivo no aparelho. Devolve uma mensagem se algo impedir. */
export async function baixar(nome: string, dados: Blob): Promise<string> {
  // dentro da prévia do Claude, o download passa pelo próprio visualizador
  const previa = (window as Previa).claude
  if (previa) {
    try {
      const downloads = await previa.use('downloads')
      if (!downloads) return 'Aqui não dá para baixar. Faça uma captura de tela.'
      await downloads.save({ filename: nome, data: dados })
      return ''
    } catch { return 'O arquivo não foi salvo. Toque no botão para tentar de novo.' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(dados)
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return ''
}

export const paraPNG = (c: HTMLCanvasElement) =>
  new Promise<Blob>((ok, erro) => c.toBlob(b => (b ? ok(b) : erro(new Error('Não consegui gerar a imagem.'))), 'image/png'))
