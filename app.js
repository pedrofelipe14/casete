// casete: cámara -> filtro (WebGL) -> cuadro final (canvas 2D) -> grabación
(() => {
const $ = id => document.getElementById(id), P = window.PRESETS;
const pantalla = $('pantalla'), ctx = pantalla.getContext('2d', { alpha: false });
const gc = document.createElement('canvas'), filma = window.Filmadora(gc);
const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.autoplay = true;
const lee = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, anota = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let preset = P.find(p => p.id === lee('casete', 'handi')) || P[0], formato = lee('formato', '4:3');
let camFps = 30, flujo = null, lado = 'environment', zoom = 1, dz = 0, vz = 0, antes = 0, ritmo = 16, lentos = 0, lento = false, grabador = null, desde = 0, ultimo = 0, toma = null, audio = null, vela = null, abriendo = false;

const TAM = { '9:16': [720, 1280], '4:3': [960, 720], '1:1': [960, 960] };
function medidas() { const [w, h] = TAM[formato] || TAM['4:3']; for (const c of [pantalla, gc]) { c.width = w; c.height = h; } ctx.fillStyle = '#0b0c0d'; ctx.fillRect(0, 0, w, h); filma?.medidas(); $('formato').textContent = formato; }

const dd = n => String(n).padStart(2, '0'), mmss = s => `${Math.floor(s / 60)}:${dd(Math.floor(s) % 60)}`;
// ---------- cuadro ----------
function cuadro(t) {
  requestAnimationFrame(cuadro);
  // zoom con motor: arranca y frena de a poco, siempre a la misma velocidad
  const seg = Math.min(.1, (t - antes) / 1000); ritmo += (t - antes - ritmo) * .05; antes = t; vz += (dz * .62 - vz) * (1 - Math.exp(-seg / .16)); if (!dz && Math.abs(vz) < .01) vz = 0;
  if (vz) { const z = Math.min(8, Math.max(1, zoom * Math.exp(vz * seg))); if (z === zoom) vz = 0; else { zoom = z; muestraZoom(); if (!dz && Math.abs(vz) < .06) { vz = 0; filma.enfoca(t / 1000); } } }
  // si el celular no llega a 60 cuadros, baja a 30 parejos
  if (flujo && !lento) { lentos = ritmo > 25 ? lentos + 1 : 0; if (lentos > 90) lento = true; }
  const fps = lento ? Math.min(30, preset.fps) : preset.fps;
  if (!flujo || video.readyState < 2 || !video.videoWidth || t - ultimo < 1000 / fps - 5) return;
  ultimo = t; const a = pantalla.width / pantalla.height, va = video.videoWidth / video.videoHeight, crop = [(va > a ? a / va : 1) / zoom, (va > a ? 1 : va / a) / zoom];
  filma.cuadro(video, { p: preset, t: t / 1000, crop, espejo: lado === 'user' ? 1 : 0, zumba: vz, rapido: !lento && preset.fps > 45 && camFps > 45 });
  ctx.drawImage(gc, 0, 0);
  if (grabador) $('reloj').textContent = mmss((t - desde) / 1000);
}

// ---------- cámara y micrófono ----------
function falla(e) {
  const x = { NotAllowedError: 'No tengo permiso para usar la cámara. En el iPhone: Ajustes, Apps, Safari, Cámara y Micrófono, "Permitir". Después volvé y tocá de nuevo.', NotFoundError: 'No encuentro ninguna cámara en este aparato.', NotReadableError: 'Otra app está usando la cámara. Cerrala y tocá de nuevo.' }[e.name];
  $('mensaje').textContent = x || (!window.isSecureContext ? 'La cámara solo anda si la página se abre con https.' : 'La cámara no arrancó. Tocá de nuevo.'); $('encender').textContent = 'probar de nuevo'; $('inicio').hidden = false; $('rec').disabled = true; console.warn(e);
}
async function abre() {
  if (abriendo) return false; abriendo = true;
  try {
    if (!filma) throw Error('sin webgl'); if (!navigator.mediaDevices) throw Error('sin camara');
    flujo?.getTracks().forEach(p => p.stop()); flujo = null;
    const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: lado }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    video.srcObject = f; await video.play(); flujo = f; camFps = f.getVideoTracks()[0].getSettings?.().frameRate || 30; lento = false; lentos = 0; ritmo = 16; microfono();
    f.getVideoTracks()[0].addEventListener('ended', () => { if (flujo === f) { corta(); flujo = null; $('mensaje').textContent = 'La cámara se apagó.'; $('encender').textContent = 'encender de nuevo'; $('inicio').hidden = false; $('rec').disabled = true; } });
    const c = f.getVideoTracks()[0].getCapabilities?.() || {}; $('luz').hidden = !c.torch; $('luz').setAttribute('aria-pressed', 'false');
    $('inicio').hidden = true; $('rec').disabled = false; return true;
  } catch (e) { falla(e); return false; } finally { abriendo = false; }
}
function microfono() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!audio) {
    const c = new A(), g = c.createBiquadFilter(), ag = c.createBiquadFilter(), niv = c.createDynamicsCompressor(), vol = c.createGain(), sale = c.createMediaStreamDestination();
    g.type = 'highpass'; ag.type = 'lowpass'; niv.knee.value = 12; niv.attack.value = .008; niv.release.value = .9; g.connect(ag).connect(niv).connect(vol).connect(sale); audio = { c, g, ag, niv, vol, sale, fuente: null };
  }
  audio.c.resume?.(); audio.fuente?.disconnect(); audio.fuente = null; if (flujo.getAudioTracks().length) { audio.fuente = audio.c.createMediaStreamSource(new MediaStream(flujo.getAudioTracks())); audio.fuente.connect(audio.g); } tono();
}
function tono() { if (!audio) return; const [a, b, n] = preset.audio; audio.niv.threshold.value = -36 * n; audio.niv.ratio.value = 1 + 7 * n; audio.vol.gain.value = 1 + .5 * n; audio.g.frequency.value = a; audio.ag.frequency.value = Math.min(b, audio.c.sampleRate / 2 - 100); }

// ---------- grabar ----------
function graba() {
  const tipo = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
  if (!tipo || !pantalla.captureStream) { avisaVisor('Este navegador no puede grabar. Actualizá el iPhone.'); return; }
  const s = pantalla.captureStream(60); audio?.sale.stream.getAudioTracks().forEach(p => s.addTrack(p));
  const partes = [], g = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 12e6, audioBitsPerSecond: 160000 });
  g.ondataavailable = e => e.data.size && partes.push(e.data);
  g.onstop = () => { s.getVideoTracks().forEach(p => p.stop()); if (partes.length) muestra(new Blob(partes, { type: tipo.split(';')[0] })); };
  g.start(1000); grabador = g; desde = performance.now(); $('rec').classList.add('graba'); $('rec').setAttribute('aria-label', 'parar'); $('estado').hidden = false; for (const b of ['formato', 'girar']) $(b).disabled = true;
  navigator.wakeLock?.request('screen').then(w => vela = w).catch(() => {});
}
function corta() { if (!grabador) return; const g = grabador; grabador = null; if (g.state !== 'inactive') g.stop(); $('rec').classList.remove('graba'); $('rec').setAttribute('aria-label', 'grabar'); $('estado').hidden = true; for (const b of ['formato', 'girar']) $(b).disabled = false; vela?.release?.().catch(() => {}); vela = null; }
function muestra(blob) {
  const n = new Date(), ext = blob.type.includes('mp4') ? 'mp4' : 'webm'; toma = new File([blob], `casete-${preset.id}-${n.getFullYear()}${dd(n.getMonth() + 1)}${dd(n.getDate())}-${dd(n.getHours())}${dd(n.getMinutes())}${dd(n.getSeconds())}.${ext}`, { type: blob.type });
  $('toma').src = URL.createObjectURL(toma); $('aviso').textContent = ''; $('borrar').textContent = 'borrar'; $('borrar').dataset.seguro = ''; $('ver').showModal();
}
async function guarda() {
  if (navigator.canShare?.({ files: [toma] }) && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ files: [toma] }); listo(); } catch (e) { if (e.name !== 'AbortError') baja(); } } else baja();
}
$('guardar').onclick = guarda;
function baja() { const a = document.createElement('a'); a.href = $('toma').src; a.download = toma.name; a.click(); listo(); }
function listo() { $('aviso').textContent = 'Listo. Si no lo ves en Fotos, tocá guardar otra vez y elegí "Guardar video".'; $('borrar').textContent = 'cerrar'; $('borrar').dataset.seguro = 'si'; }
$('borrar').onclick = () => { const b = $('borrar'); if (!b.dataset.seguro) { b.dataset.seguro = 'si'; b.textContent = '¿seguro? borrar'; return; } $('ver').close(); };
$('ver').addEventListener('cancel', e => { if (!$('borrar').dataset.seguro) e.preventDefault(); });
$('ver').addEventListener('close', () => { const v = $('toma'), u = v.src; v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); toma = null; });

// ---------- mandos ----------
let tz; function avisaVisor(x) { const z = $('zoomtxt'); z.textContent = x; z.hidden = false; clearTimeout(tz); tz = setTimeout(() => z.hidden = true, 2200); }
function muestraZoom() { avisaVisor(`zoom ${zoom.toFixed(1)}x`); }
for (const [id, d] of [['lejos', -1], ['cerca', 1]]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); dz = d; }); for (const x of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(x, () => dz = 0); b.addEventListener('click', e => { if (e.detail === 0) { zoom = Math.min(8, Math.max(1, zoom * (d > 0 ? 1.25 : .8))); muestraZoom(); } }); b.addEventListener('contextmenu', e => e.preventDefault()); }
const dedos = new Map(); let sep = 0; const V = document.querySelector('.visor');
V.addEventListener('pointerdown', e => dedos.set(e.pointerId, e));
V.addEventListener('pointermove', e => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, e); if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (sep) { zoom = Math.min(8, Math.max(1, zoom * d / sep)); muestraZoom(); } sep = d; } });
for (const x of ['pointerup', 'pointercancel', 'pointerleave']) V.addEventListener(x, e => { dedos.delete(e.pointerId); sep = 0; });
$('encender').onclick = async () => { $('encender').disabled = true; await abre(); $('encender').disabled = false; };
$('rec').onclick = () => grabador ? corta() : graba();
$('girar').onclick = async () => { if (!flujo || grabador) return; lado = lado === 'user' ? 'environment' : 'user'; zoom = 1; await abre(); };
$('formato').onclick = () => { const k = Object.keys(TAM); formato = k[(k.indexOf(formato) + 1) % k.length]; anota('formato', formato); medidas(); };
$('luz').onclick = async () => { const on = $('luz').getAttribute('aria-pressed') !== 'true'; try { await flujo.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] }); $('luz').setAttribute('aria-pressed', on); } catch { avisaVisor('la linterna no anda con esta cámara'); } };
function elige(p) { preset = p; anota('casete', p.id); tono(); document.querySelectorAll('.cas').forEach(b => { const s = b.dataset.id === p.id; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; }); }
for (const p of P) { const b = document.createElement('button'); b.className = 'cas'; b.dataset.id = p.id; b.setAttribute('role', 'radio'); b.style.setProperty('--color', p.tinta); b.style.setProperty('--papel', p.papel); const e = document.createElement('span'); e.className = 'eti'; e.textContent = p.nombre; const d = document.createElement('small'); d.textContent = p.detalle; e.append(d); b.append(e); b.onclick = () => { elige(p); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; $('estante').append(b); }
$('estante').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (P.indexOf(preset) + d + P.length) % P.length; elige(P[i]); $('estante').children[i].focus(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) corta(); else if (flujo && flujo.getVideoTracks()[0].readyState !== 'live') abre(); else { video.play().catch(() => {}); audio?.c.resume?.(); } });
elige(preset); medidas(); requestAnimationFrame(cuadro);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
