// Las filmadoras de la app. Cada una es una cámara simulada, no un filtro de color.
// Para sumar una, copiá un bloque y cambiá los números.
// fps: 60 = movimiento fluido de video; 18 a 24 = película · campos: 1 = graba medio cuadro por vez, como las de cinta
// luma: cuánto se ablanda el detalle · croma: cuánto se corre y funde el color · filo: realce electrónico de los bordes
// calor: balance de blancos cálido · quema: qué tan rápido se queman los blancos · negros: sombras levantadas (menos de 0 = más tapadas)
// contraste y sat: 1 = normal · brillo: resplandor de las luces · ruido: con poca luz sube solo · estela: arrastre del movimiento
// lente: cuánto más cerrada que la del celular · rango: cuánto se separan luces y sombras (0 = parejo como el celular)
// iris y blancos: segundos que tarda en acomodar la luz y el color · foco: cuánto busca el foco · vineta: bordes oscuros
// audio: grave y agudo = dónde corta · cuerpo = voz gruesa y encajonada · nivela = sube solo en los silencios (0 a 1)
//        motor = ruido de la cinta girando y del zoom · soplido = siseo
window.PRESETS = [
  { id: 'handi', nombre: 'handicam', detalle: '1996', tinta: '#1f5fbf', papel: '#f2efe6',
    fps: 60, campos: 1, luma: 2.05, croma: 1.0, filo: 1.0, calor: .85, quema: 1.0, negros: .012, contraste: 1.034, sat: 1.0, brillo: .45, ruido: 0.015, estela: .16, iris: .75, blancos: 2.4, foco: 1, lente: 1.35, rango: 0.42, vineta: .05, audio: { grave: 75, agudo: 7000, cuerpo: 8, nivela: 1, motor: 1, soplido: 1 } },
  { id: 'verano', nombre: 'verano', detalle: 'al sol', tinta: '#e39a1c', papel: '#fbeecb',
    fps: 60, campos: 1, luma: 2.0, croma: 1.1, filo: .95, calor: 1.05, quema: 1.06, negros: .025, contraste: 1.015, sat: 1.12, brillo: .70, ruido: 0.013, estela: .14, iris: .9, blancos: 3, foco: 1, lente: 1.35, rango: 0.42, vineta: .07, audio: { grave: 80, agudo: 7500, cuerpo: 7, nivela: 1, motor: 0.9, soplido: 0.9 } },
  { id: 'cumple', nombre: 'cumpleaños', detalle: 'luz de casa', tinta: '#d8402f', papel: '#f6e2cf',
    fps: 60, campos: 1, luma: 2.15, croma: 1.25, filo: .9, calor: 1.5, quema: 1.0, negros: .020, contraste: 1.034, sat: 1.0, brillo: .60, ruido: 0.030, estela: .32, iris: 1.0, blancos: 3.5, foco: 1.2, lente: 1.35, rango: 0.38, vineta: .10, audio: { grave: 75, agudo: 6500, cuerpo: 8, nivela: 1, motor: 1.1, soplido: 1.1 } },
  { id: 'recuerdo', nombre: 'recuerdo', detalle: 'cinta gastada', tinta: '#b98a6a', papel: '#f3e6da',
    fps: 60, campos: 1, luma: 2.5, croma: 1.6, filo: .9, calor: .75, quema: .95, negros: .075, contraste: 0.902, sat: 0.85, brillo: .55, ruido: 0.022, estela: .24, iris: 1.0, blancos: 3, foco: 1, lente: 1.35, rango: 0.3, vineta: .05, audio: { grave: 90, agudo: 5000, cuerpo: 9, nivela: 1, motor: 1.3, soplido: 1.8 } },
  { id: 'minidv', nombre: 'mini dv', detalle: '2003', tinta: '#5b6470', papel: '#e8ecef',
    fps: 60, campos: 1, luma: 1.4, croma: .5, filo: .9, calor: .3, quema: 1.04, negros: .0, contraste: 1.053, sat: 1.02, brillo: .28, ruido: 0.009, estela: .08, iris: .55, blancos: 1.8, foco: .8, lente: 1.3, rango: 0.38, vineta: .03, audio: { grave: 70, agudo: 12000, cuerpo: 4, nivela: 0.9, motor: 0.7, soplido: 0.35 } },
  { id: 'super8', nombre: 'super 8', detalle: 'película', tinta: '#1e8a6a', papel: '#dff0e4',
    fps: 18, campos: 0, luma: 1.5, croma: .3, filo: 0, calor: 1.1, quema: .85, negros: .045, contraste: 1.053, sat: 0.98, brillo: .60, ruido: 0.034, estela: .18, iris: 1.4, blancos: 60, foco: 0, lente: 1.35, rango: 0.35, vineta: .30, audio: { grave: 120, agudo: 4800, cuerpo: 7, nivela: 0.8, motor: 1.6, soplido: 1.8 } },
  { id: 'limpio', nombre: 'sin efecto', detalle: 'normal', tinta: '#8b8f94', papel: '#ffffff', limpio: true, fps: 60, audio: { grave: 20, agudo: 18000, cuerpo: 0, nivela: 0, motor: 0, soplido: 0 } },
];
