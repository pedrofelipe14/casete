// Los casetes de la app. Para sumar uno, copiá un bloque y cambiá los números.
// lineas: definición (menos = más viejo) · blur: imagen lavada · croma: cuánto se corren los colores
// filo: borde marcado · ruido: nieve · barrido: rayitas · temblor: líneas que bailan · banda: franja rota abajo
// baile: el cuadro se mueve · rayas: rayones de película · estela: rastro del movimiento · fps: cuadros por segundo
// audio: [grave que corta, agudo que corta, soplido]
window.PRESETS = [
  { id: 'hi8', nombre: 'handicam 96', detalle: 'Hi8', color: '#1f5fbf', papel: '#f2efe6',
    lineas: 400, blur: 1.6, croma: 9, filo: 0.42, ruido: 0.09, barrido: .10, temblor: .0009, banda: 0, baile: 0, rayas: 0, vineta: .18, estela: .16,
    sat: 1.08, contraste: 0.97, brillo: 0.015, sombra: [.05, .042, .07], luz: [1.03, 1.0, .95], fps: 30, osd: 'cam', audio: [160, 6500, .006] },
  { id: 'minidv', nombre: 'mini dv 2003', detalle: 'digital', color: '#5b6470', papel: '#e8ecef',
    lineas: 480, blur: .9, croma: 5, filo: 0.6, ruido: .035, barrido: .12, temblor: 0, banda: 0, baile: 0, rayas: 0, vineta: .08, estela: .06,
    sat: 1.05, contraste: 1.05, brillo: .0, sombra: [.0, .01, .02], luz: [.97, 1.0, 1.05], fps: 30, osd: 'cam', audio: [120, 9000, .003] },
  { id: 'vhs', nombre: 'vhs gastado', detalle: 'T-120', color: '#d8402f', papel: '#f6e7c8',
    lineas: 240, blur: 2.8, croma: 17, filo: 0.5, ruido: .13, barrido: .16, temblor: .0030, banda: 1, baile: .001, rayas: 0, vineta: .25, estela: .22,
    sat: 1.32, contraste: 0.92, brillo: .02, sombra: [.08, .05, .08], luz: [1.06, .98, .92], fps: 30, osd: 'vhs', audio: [200, 4200, .014] },
  { id: 'noche', nombre: 'visión nocturna', detalle: '0 lux', color: '#1e9a57', papel: '#d9f2df',
    lineas: 360, blur: 1.8, croma: 0, filo: 0.5, ruido: .17, barrido: .12, temblor: .0006, banda: 0, baile: 0, rayas: 0, vineta: .45, estela: .40,
    sat: 0, contraste: 1.22, brillo: .12, sombra: [.0, .07, .03], luz: [.52, 1.12, .62], fps: 30, osd: 'cam', audio: [180, 6000, .010] },
  { id: 'super8', nombre: 'super 8', detalle: '18 cps', color: '#e39a1c', papel: '#fbeecb',
    lineas: 620, blur: 1.5, croma: 2, filo: .3, ruido: .12, barrido: 0, temblor: 0, banda: 0, baile: .0045, rayas: 1, vineta: .62, estela: .05,
    sat: .92, contraste: 1.04, brillo: .02, sombra: [.075, .035, .01], luz: [1.12, 1.0, .74], fps: 18, osd: '', audio: [300, 3600, .012] },
  { id: 'digi', nombre: 'camarita 2006', detalle: '5 MP', color: '#c64a93', papel: '#f7e3ee',
    lineas: 300, blur: .7, croma: 3, filo: 0.75, ruido: .06, barrido: 0, temblor: 0, banda: 0, baile: 0, rayas: 0, vineta: .20, estela: .03,
    sat: 1.25, contraste: 1.12, brillo: .05, sombra: [.0, .0, .03], luz: [1.0, 1.0, 1.07], fps: 15, osd: 'digi', audio: [350, 3800, .008] },
  { id: 'seguridad', nombre: 'cámara de seguridad', detalle: 'CAM 02', color: '#2b2f33', papel: '#d5d9d6',
    lineas: 230, blur: 1.6, croma: 0, filo: 0.5, ruido: .10, barrido: .20, temblor: .0008, banda: 0, baile: 0, rayas: 0, vineta: .35, estela: .0,
    sat: .06, contraste: 1.05, brillo: .03, sombra: [.02, .03, .03], luz: [.95, 1.0, .97], fps: 8, osd: 'seg', audio: [400, 3000, .016] },
  { id: 'limpio', nombre: 'sin efecto', detalle: 'normal', color: '#8b8f94', papel: '#ffffff',
    lineas: 0, blur: 0, croma: 0, filo: 0, ruido: 0, barrido: 0, temblor: 0, banda: 0, baile: 0, rayas: 0, vineta: 0, estela: 0,
    sat: 1, contraste: 1, brillo: 0, sombra: [0, 0, 0], luz: [1, 1, 1], fps: 30, osd: '', audio: [20, 18000, 0] },
];
