// Las filmadoras de la app. Cada una es una cámara simulada, no un filtro de color.
// Para sumar una, copiá un bloque y cambiá los números.
// fps: 60 = movimiento fluido de video; 18 a 24 = película · campos: 1 = graba medio cuadro por vez, como las de cinta
// luma: cuánto se ablanda el detalle · croma: cuánto se corre y funde el color · filo: realce electrónico de los bordes
// calor: balance de blancos cálido · quema: qué tan rápido se queman los blancos · negros: sombras levantadas (menos de 0 = más tapadas)
// contraste y sat: 1 = normal · brillo: resplandor de las luces · ruido: con poca luz sube solo · estela: arrastre del movimiento
// iris y blancos: segundos que tarda en acomodar la luz y el color · foco: cuánto busca el foco · vineta: bordes oscuros
// audio: [grave que corta, agudo que corta, cuánto nivela el micrófono (0 a 1)]
window.PRESETS = [
  { id: 'handi', nombre: 'handicam', detalle: '1996', tinta: '#1f5fbf', papel: '#f2efe6',
    fps: 60, campos: 1, luma: 1.15, croma: 1.0, filo: .65, calor: .85, quema: 1.0, negros: .012, contraste: 1.034, sat: 0.903, brillo: .45, ruido: 0.015, estela: .16, iris: .75, blancos: 2.4, foco: 1, vineta: .05, audio: [130, 8500, 1] },
  { id: 'verano', nombre: 'verano', detalle: 'al sol', tinta: '#e39a1c', papel: '#fbeecb',
    fps: 60, campos: 1, luma: 1.15, croma: 1.1, filo: .70, calor: 1.05, quema: 1.06, negros: .025, contraste: 1.015, sat: 0.998, brillo: .70, ruido: 0.013, estela: .14, iris: .9, blancos: 3, foco: 1, vineta: .07, audio: [130, 8500, 1] },
  { id: 'cumple', nombre: 'cumpleaños', detalle: 'luz de casa', tinta: '#d8402f', papel: '#f6e2cf',
    fps: 60, campos: 1, luma: 1.35, croma: 1.4, filo: .60, calor: 1.5, quema: 1.0, negros: .020, contraste: 1.034, sat: 0.903, brillo: .60, ruido: 0.030, estela: .32, iris: 1.0, blancos: 3.5, foco: 1.2, vineta: .10, audio: [140, 7500, 1] },
  { id: 'recuerdo', nombre: 'recuerdo', detalle: 'cinta gastada', tinta: '#b98a6a', papel: '#f3e6da',
    fps: 60, campos: 1, luma: 1.7, croma: 1.7, filo: .55, calor: .75, quema: .95, negros: .075, contraste: 0.902, sat: 0.671, brillo: .55, ruido: 0.022, estela: .24, iris: 1.0, blancos: 3, foco: 1, vineta: .05, audio: [160, 6500, 1] },
  { id: 'minidv', nombre: 'mini dv', detalle: '2003', tinta: '#5b6470', papel: '#e8ecef',
    fps: 60, campos: 1, luma: .75, croma: .55, filo: .85, calor: .3, quema: 1.04, negros: .0, contraste: 1.053, sat: 0.929, brillo: .28, ruido: 0.009, estela: .08, iris: .55, blancos: 1.8, foco: .8, vineta: .03, audio: [100, 12000, .8] },
  { id: 'super8', nombre: 'super 8', detalle: 'película', tinta: '#1e8a6a', papel: '#dff0e4',
    fps: 18, campos: 0, luma: 1.2, croma: .4, filo: 0, calor: 1.1, quema: .85, negros: .045, contraste: 1.053, sat: 0.817, brillo: .60, ruido: 0.034, estela: .18, iris: 1.4, blancos: 60, foco: 0, vineta: .30, audio: [180, 6000, .8] },
  { id: 'limpio', nombre: 'sin efecto', detalle: 'normal', tinta: '#8b8f94', papel: '#ffffff', limpio: true, fps: 60, audio: [20, 18000, 0] },
];
