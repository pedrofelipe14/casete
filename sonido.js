// sonido: simula el micrófono de una filmadora de cinta.
// micrófono (mono, con cuerpo y pocos agudos) + motor de la cinta -> nivel automático lento -> saturación -> soplido
window.Sonido = () => {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  const c = new A(), N = (t, o = {}) => { const n = c.createBiquadFilter(); n.type = t; Object.assign(n.Q, { value: o.q ?? .7 }); n.frequency.value = o.f; n.gain.value = o.g ?? 0; return n; }, G = v => { const g = c.createGain(); g.gain.value = v; return g; };
  const entra = G(1); entra.channelCount = 1; entra.channelCountMode = 'explicit';
  const grave = N('highpass', { f: 70 }), cuerpo = N('peaking', { f: 230, q: .6 }), caja = N('peaking', { f: 900, q: 1.1 }), brillo = N('highshelf', { f: 2600 }), agudo = N('lowpass', { f: 7500 }), agudo2 = N('lowpass', { f: 9500, q: .5 });
  const suma = G(1), nivel = G(1), oido = c.createAnalyser(), topa = c.createWaveShaper(), sale = c.createMediaStreamDestination(); oido.fftSize = 2048;
  const curva = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 3; curva[i] = Math.tanh(x * 1.15) * .82; } const antes = G(1 / 3); topa.curve = curva;
  entra.connect(grave).connect(cuerpo).connect(caja).connect(brillo).connect(agudo).connect(agudo2).connect(suma); suma.connect(oido); suma.connect(nivel).connect(antes).connect(topa).connect(sale);
  // ruidos propios de la cámara, hechos acá mismo: vueltas del tambor (30 por segundo) con sus armónicos, roce y soplido
  const S = c.sampleRate, lazo = (seg, f) => { const b = c.createBuffer(1, S * seg, S), d = b.getChannelData(0), m = {}; for (let i = 0; i < d.length; i++) d[i] = f(i / S, m); const n = c.createBufferSource(); n.buffer = b; n.loop = true; n.start(); return n; };
  const az = () => Math.random() * 2 - 1, TAU = Math.PI * 2;
  const tonos = [[60, .5], [90, .35], [150, .5], [180, .45], [240, .55], [300, .4], [450, .3], [600, .22], [900, .16], [1350, .07], [2250, .04]].map(([f, a]) => [f, a, Math.random() * 6]);
  const motor = lazo(4, (t, m) => { m.r = (m.r || 0) * .82 + az() * .18; let x = 0; for (const [f, a, p] of tonos) x += a * Math.sin(TAU * f * t + p); return x * .22 * (1 + .18 * Math.sin(TAU * 2.5 * t)) + m.r * 1.1; });
  const servo = lazo(2, (t, m) => { m.r = (m.r || 0) * .6 + az() * .4; const f = 212 + 0 * t; return .30 * Math.sin(TAU * f * t) + .26 * Math.sin(TAU * f * 2 * t + 1) + .22 * Math.sin(TAU * f * 3 * t) * (1 + .5 * Math.sin(TAU * 26 * t)) + .10 * Math.sin(TAU * f * 6 * t) + m.r * .5; });
  const cinta = lazo(3, () => az() * .5), gm = G(0), gz = G(0), gc = G(0), fc = N('highpass', { f: 1500 }), fc2 = N('lowpass', { f: 8000 });
  motor.connect(gm).connect(suma); servo.connect(gz).connect(suma); cinta.connect(fc).connect(fc2).connect(gc).connect(sale);
  let fuente = null, p = null, g = 1, ult = 0; const datos = new Float32Array(2048);
  return {
    c, sale,
    enchufa(flujo) { fuente?.disconnect(); fuente = null; if (flujo.getAudioTracks().length) { fuente = c.createMediaStreamSource(new MediaStream(flujo.getAudioTracks())); fuente.connect(entra); } },
    pone(x) { p = x; const lim = f => Math.min(f, S / 2 - 100); grave.frequency.value = x.grave; cuerpo.gain.value = x.cuerpo; caja.gain.value = x.cuerpo * .35; brillo.gain.value = -x.cuerpo * .45; agudo.frequency.value = lim(x.agudo); agudo2.frequency.value = lim(x.agudo * 1.25); gm.gain.value = x.motor * .0050; gc.gain.value = x.soplido * .0055; if (!x.nivela) { g = 1; nivel.gain.value = 1; } },
    // nivel automático: baja rápido con un grito y sube despacio en el silencio, por eso el ruido "respira"
    cuadro(t, zumba) {
      if (!p || t - ult < .03) return; const dt = Math.min(.2, t - ult); ult = t; gz.gain.setTargetAtTime(p.motor * .011 * Math.min(1, Math.abs(zumba) * 1.8), c.currentTime, .04);
      if (!p.nivela) return; oido.getFloatTimeDomainData(datos); let s = 0; for (const x of datos) s += x * x; const r = Math.sqrt(s / 2048), meta = Math.min(9, Math.max(.3, 0.2 / Math.max(r, .0001)));
      g += (meta - g) * (1 - Math.exp(-dt / (meta < g ? .09 : 3.2))); nivel.gain.setTargetAtTime(1 + (g - 1) * p.nivela, c.currentTime, .03);
    },
  };
};
