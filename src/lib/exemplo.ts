/** Desenha o morango de exemplo, para o app não abrir vazio. */
export function exemplo(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = c.height = 400
  const x = c.getContext('2d')!
  const pintar = (cor: string, contorno = false) => {
    x.fillStyle = cor
    x.fill()
    if (contorno) { x.lineWidth = 14; x.strokeStyle = '#17171A'; x.stroke() }
  }
  x.beginPath()
  x.moveTo(200, 375)
  x.bezierCurveTo(110, 340, 35, 240, 50, 150)
  x.bezierCurveTo(65, 80, 160, 80, 200, 110)
  x.bezierCurveTo(240, 80, 335, 80, 350, 150)
  x.bezierCurveTo(365, 240, 290, 340, 200, 375)
  pintar('#C4202F', true)
  x.beginPath()
  const folha = [[200, 130], [120, 155], [140, 105], [75, 90], [160, 80], [185, 25], [220, 25], [240, 80], [325, 90], [260, 105], [280, 155]]
  folha.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
  x.closePath()
  pintar('#1E8C4A', true)
  for (const [a, b] of [[120, 200], [200, 190], [280, 200], [155, 255], [245, 255], [200, 310]]) {
    x.beginPath()
    x.ellipse(a, b, 11, 16, 0, 0, 7)
    pintar('#F7D117')
  }
  return c
}
