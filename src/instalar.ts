interface Convite extends Event { prompt(): Promise<unknown> }

let convite: Convite | null = null
const ouvintes = new Set<(c: Convite | null) => void>()
const avisar = (c: Convite | null) => { convite = c; ouvintes.forEach(f => f(c)) }

/** Liga o modo offline e guarda o convite de instalação do navegador. */
export function prepararInstalacao() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); avisar(e as Convite) })
  window.addEventListener('appinstalled', () => avisar(null))
  if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && !('claude' in window))
    window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

export function observarConvite(f: (c: Convite | null) => void) {
  ouvintes.add(f)
  f(convite)
  return () => { ouvintes.delete(f) }
}
