// Los casetes de la app. Para sumar uno, copiá un bloque y cambiá los números.
// suave: cuánto se ablanda la imagen · color: cuánto se funden los colores · brillo: resplandor de las luces
// calor: tono cálido (negativo = frío) · negros: cuánto se levantan las sombras · crema: blancos menos duros
// contraste y sat (saturación): 1 = normal · grano: textura fina · vineta: bordes oscuros · fps: cuadros por segundo
// audio: [grave que corta, agudo que corta]
window.PRESETS = [
  { id: 'handi', nombre: 'handicam', detalle: '1996', tinta: '#1f5fbf', papel: '#f2efe6',
    suave: 1.0, color: 1.0, brillo: .42, calor: .85, negros: .055, crema: .75, contraste: .98, sat: 1.06, grano: .022, vineta: .10, fps: 30, audio: [110, 9000] },
  { id: 'verano', nombre: 'verano', detalle: 'al sol', tinta: '#e39a1c', papel: '#fbeecb',
    suave: 1.0, color: 1.1, brillo: .62, calor: 1.0, negros: .070, crema: .85, contraste: .96, sat: 1.12, grano: .020, vineta: .14, fps: 30, audio: [110, 9000] },
  { id: 'cumple', nombre: 'cumpleaños', detalle: 'luz de casa', tinta: '#d8402f', papel: '#f6e2cf',
    suave: 1.25, color: 1.4, brillo: .55, calor: 1.35, negros: .050, crema: .80, contraste: 1.02, sat: 1.04, grano: .034, vineta: .20, fps: 30, audio: [130, 8000] },
  { id: 'recuerdo', nombre: 'recuerdo', detalle: 'desteñido', tinta: '#b98a6a', papel: '#f3e6da',
    suave: 1.35, color: 1.3, brillo: .50, calor: .70, negros: .115, crema: 1.0, contraste: .88, sat: .80, grano: .026, vineta: .08, fps: 30, audio: [140, 7500] },
  { id: 'minidv', nombre: 'mini dv', detalle: '2003', tinta: '#5b6470', papel: '#e8ecef',
    suave: .7, color: .8, brillo: .28, calor: .18, negros: .030, crema: .55, contraste: 1.05, sat: 1.04, grano: .014, vineta: .06, fps: 30, audio: [90, 11000] },
  { id: 'super8', nombre: 'super 8', detalle: 'película', tinta: '#1e8a6a', papel: '#dff0e4',
    suave: .9, color: .6, brillo: .48, calor: .90, negros: .060, crema: .90, contraste: 1.08, sat: .94, grano: .060, vineta: .34, fps: 24, audio: [160, 7000] },
  { id: 'limpio', nombre: 'sin efecto', detalle: 'normal', tinta: '#8b8f94', papel: '#ffffff',
    suave: 0, color: 0, brillo: 0, calor: 0, negros: 0, crema: 0, contraste: 1, sat: 1, grano: 0, vineta: 0, fps: 30, audio: [20, 18000] },
];
