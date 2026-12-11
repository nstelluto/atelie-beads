import * as ort from 'onnxruntime-web/wasm'

/** IA que separa o assunto do fundo. Roda no próprio aparelho: a foto não é enviada. */
const LADO = 320
const MEDIA = [0.485, 0.456, 0.406], DESVIO = [0.229, 0.224, 0.225]

let sessao: Promise<ort.InferenceSession> | null = null

async function baixar(arquivo: string): Promise<ArrayBuffer> {
  const r = await fetch(new URL(`ia/${arquivo}`, document.baseURI))
  if (!r.ok) throw new Error('Não consegui baixar a IA. Verifique a internet.')
  return r.arrayBuffer()
}

/** A prévia do Claude não aceita arquivos .onnx: lá o modelo vai como texto dentro de um .json. */
async function modelo(): Promise<Uint8Array> {
  try { return new Uint8Array(await baixar('u2netp.onnx')) }
  catch {
    const { base64 } = JSON.parse(new TextDecoder().decode(await baixar('u2netp.json'))) as { base64: string }
    return Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  }
}

function carregar() {
  sessao ??= (async () => {
    ort.env.wasm.numThreads = 1
    ort.env.wasm.wasmBinary = await baixar('ort-wasm-simd-threaded.wasm')
    return ort.InferenceSession.create(await modelo())
  })()
  sessao.catch(() => { sessao = null }) // permite tentar de novo
  return sessao
}

export interface Mascara { dados: Float32Array; lado: number }

export async function separarAssunto(imagem: HTMLImageElement | HTMLCanvasElement): Promise<Mascara> {
  const s = await carregar()
  const c = document.createElement('canvas')
  c.width = c.height = LADO
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.fillStyle = '#fff'
  x.fillRect(0, 0, LADO, LADO)
  x.drawImage(imagem, 0, 0, LADO, LADO)
  const { data } = x.getImageData(0, 0, LADO, LADO)
  let maximo = 1
  for (let i = 0; i < data.length; i += 4) maximo = Math.max(maximo, data[i], data[i + 1], data[i + 2])
  const entrada = new Float32Array(3 * LADO * LADO)
  for (let p = 0; p < LADO * LADO; p++)
    for (let k = 0; k < 3; k++) entrada[k * LADO * LADO + p] = (data[p * 4 + k] / maximo - MEDIA[k]) / DESVIO[k]
  const saida = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', entrada, [1, 3, LADO, LADO]) })
  const bruto = saida[s.outputNames[0]].data as Float32Array
  let min = Infinity, max = -Infinity
  for (const v of bruto) { min = Math.min(min, v); max = Math.max(max, v) }
  return { dados: bruto.map(v => (v - min) / (max - min || 1)), lado: LADO }
}
