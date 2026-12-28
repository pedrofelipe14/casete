// casete: cámara -> filtro (WebGL) -> cuadro final con la fecha (canvas 2D) -> grabación
(() => {
const $ = id => document.getElementById(id), P = window.PRESETS;
const pantalla = $('pantalla'), ctx = pantalla.getContext('2d', { alpha: false });
const gc = document.createElement('canvas'), gl = gc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.autoplay = true;
const lee = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, anota = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let preset = P.find(p => p.id === lee('casete', 'hi8')) || P[0], formato = lee('formato', '9:16'), dia = lee('dia', 'hoy');
let flujo = null, lado = 'environment', zoom = 1, dz = 0, grabador = null, desde = 0, ultimo = 0, toma = null, audio = null, vela = null, abriendo = false;

// ---------- filtro ----------
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 crop,res;uniform vec3 sombra,luz;
uniform float T,espejo,lineas,blur,croma,filo,ruido,barrido,temblor,banda,baile,rayas,vineta,sat,contraste,brillo;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 s(vec2 p){p=clamp(p,.001,.999);p=(p-.5)*crop+.5;if(espejo>.5)p.x=1.-p.x;return texture2D(t,p).rgb;}
float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec2 u=v;if(lineas<1.){gl_FragColor=vec4(s(u),1.);return;}
 float cu=floor(T*30.);u+=baile*(vec2(h(vec2(cu,1.)),h(vec2(cu,2.)))-.5)*2.;
 float L=floor(u.y*lineas),px=1./max(lineas*res.x/res.y,1.);u.y=(L+.5)/lineas;
 u.x+=(h(vec2(L,cu))-.5)*temblor*2.+temblor*.8*sin(u.y*9.+T*2.);
 float b=0.;if(banda>.5){b=smoothstep(.055,.0,v.y);float pasa=smoothstep(.03,.0,abs(v.y-fract(T*.11)*1.6+.2));b=max(b,pasa*.45);u.x+=b*(.02+.05*(h(vec2(L,cu+3.))-.5));}
 float y=0.,yw=0.;vec3 c=vec3(0.);
 for(int i=-3;i<=3;i++){float k=float(i);vec3 q=s(u+vec2(k*px*blur*.42,0.));float g=exp(-k*k*.28);y+=Y(q)*g;yw+=g;}y/=yw;
 float an=0.;for(int i=-3;i<=3;i++){float k=float(i);vec3 q=s(u+vec2(k*px*(croma*.33)-px*croma*.25,0.));c+=q-Y(q);an+=Y(s(u+vec2(k*px*2.2,0.)));}c/=7.;an/=7.;
 y+=(y-an)*filo;y+=smoothstep(.72,1.,an)*.12;
 float n=h(gl_FragCoord.xy*.5+vec2(cu*17.,cu*31.))-.5,nl=h(vec2(floor(v.x*lineas*.5),L+cu*7.))-.5;
 y+=(n*.5+nl*.8)*ruido*(1.25-y*.7);
 y=(y-.5)*contraste+.5+brillo;
 vec3 o=y+c*sat;o=sombra*(1.-o)+o*luz;
 o*=1.-barrido*(.5+.5*sin(v.y*lineas*3.14159*2.));
 if(b>0.)o=mix(o,vec3(.75)*step(.80,h(vec2(floor(v.x*90.),L+cu*3.)))+o*.8,b*.8);
 if(rayas>.5){float seg=floor(T*7.);float x=h(vec2(seg,5.));if(h(vec2(seg,9.))>.55)o+=.22*smoothstep(.0016,.0,abs(v.x-x-.002*sin(v.y*8.)));vec2 m=vec2(h(vec2(cu,7.)),h(vec2(cu,8.)));o-=.6*smoothstep(.007,.003,length((v-m)*vec2(res.x/res.y,1.)))*step(.7,h(vec2(cu,11.)));o*=.95+.07*h(vec2(cu,4.));}
 vec2 d=(v-.5)*1.25;o*=1.-vineta*smoothstep(.12,.85,dot(d,d));
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
const U = {};
if (gl) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const n of 'crop res sombra luz T espejo lineas blur croma filo ruido barrido temblor banda baile rayas vineta sat contraste brillo'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
}
const TAM = { '9:16': [720, 1280], '4:3': [960, 720], '1:1': [960, 960] };
function medidas() { const [w, h] = TAM[formato] || TAM['9:16']; for (const c of [pantalla, gc]) { c.width = w; c.height = h; } ctx.fillStyle = '#0b0c0d'; ctx.fillRect(0, 0, w, h); $('formato').textContent = formato; }

// ---------- letras quemadas en el video ----------
const MES = 'ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC'.split(' '), dd = n => String(n).padStart(2, '0');
function ahora() { const a = new Date(); if (dia !== 'hoy' && dia !== 'no') { const [y, m, d] = dia.split('-').map(Number); if (y) { a.setFullYear(y, m - 1, d); } } return a; }
const mmss = s => `${Math.floor(s / 3600)}:${dd(Math.floor(s / 60) % 60)}:${dd(Math.floor(s) % 60)}`;
function letras(t) {
  const o = preset.osd; if (!o) return;
  const W = pantalla.width, H = pantalla.height, k = Math.min(W, H) / 720, m = 46 * k, a = ahora(), f = dia !== 'no', s = grabador ? (t - desde) / 1000 : 0;
  const pon = (x, px, py, tam, col = '#f4f4ee', al = 'left') => { ctx.font = `${Math.round(tam * k)}px VT323,monospace`; ctx.textAlign = al; ctx.lineJoin = 'round'; ctx.lineWidth = 7 * k; ctx.strokeStyle = 'rgba(12,12,14,.78)'; ctx.strokeText(x, px, py); ctx.fillStyle = col; ctx.fillText(x, px, py); };
  const fe = `${MES[a.getMonth()]} ${a.getDate()} ${a.getFullYear()}`, ho = `${a.getHours() < 12 ? 'AM' : 'PM'} ${a.getHours() % 12 || 12}:${dd(a.getMinutes())}`;
  ctx.textBaseline = 'alphabetic';
  if (o === 'cam') {
    pon(grabador ? 'REC' : 'STBY', W - m - 150 * k, m + 34 * k, 50, '#f4f4ee', 'right'); pon(mmss(s), W - m, m + 34 * k, 50, '#f4f4ee', 'right');
    for (const [c, l] of [['rgba(12,12,14,.78)', 11], ['#f4f4ee', 4]]) { ctx.strokeStyle = c; ctx.lineWidth = l * k; ctx.strokeRect(m, m + 6 * k, 54 * k, 26 * k); } ctx.fillStyle = '#f4f4ee'; ctx.fillRect(m + 54 * k, m + 13 * k, 6 * k, 12 * k); ctx.fillRect(m + 6 * k, m + 12 * k, 28 * k, 14 * k);
    if (preset.id === 'noche') pon('NOCHE', m, m + 84 * k, 44);
    if (f) { pon(ho, m, H - m - 48 * k, 54); pon(fe, m, H - m, 54); }
  } else if (o === 'vhs') { pon(grabador ? 'REC ●' : 'PAUSA', m, m + 40 * k, 62); pon('SP ' + mmss(s), m, H - m, 54); if (f) { pon(ho, W - m, H - m - 52 * k, 54, '#f4f4ee', 'right'); pon(fe, W - m, H - m, 54, '#f4f4ee', 'right'); } }
  else if (o === 'digi') { if (f) pon(`${dd(a.getDate())}/${dd(a.getMonth() + 1)}/${a.getFullYear()} ${dd(a.getHours())}:${dd(a.getMinutes())}`, W - m, H - m, 50, '#ff9d2e', 'right'); }
  else if (o === 'seg') { pon('CAM 02', m, m + 34 * k, 48); if (f) pon(`${dd(a.getDate())}-${dd(a.getMonth() + 1)}-${a.getFullYear()} ${dd(a.getHours())}:${dd(a.getMinutes())}:${dd(a.getSeconds())}`, W - m, m + 34 * k, 48, '#f4f4ee', 'right'); }
}

// ---------- cuadro ----------
function cuadro(t) {
  requestAnimationFrame(cuadro);
  if (dz) { zoom = Math.min(8, Math.max(1, zoom * (1 + dz * .018))); muestraZoom(); }
  if (!flujo || video.readyState < 2 || !video.videoWidth || t - ultimo < 1000 / preset.fps - 5) return;
  ultimo = t; const W = pantalla.width, H = pantalla.height, va = video.videoWidth / video.videoHeight, a = W / H, cx = (va > a ? a / va : 1) / zoom, cy = (va > a ? 1 : va / a) / zoom;
  gl.viewport(0, 0, W, H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
  gl.uniform2f(U.crop, cx, cy); gl.uniform2f(U.res, W, H); gl.uniform1f(U.T, (t / 1000) % 600); gl.uniform1f(U.espejo, lado === 'user' ? 1 : 0); gl.uniform3fv(U.sombra, preset.sombra); gl.uniform3fv(U.luz, preset.luz);
  for (const n of ['lineas', 'blur', 'croma', 'filo', 'ruido', 'barrido', 'temblor', 'banda', 'baile', 'rayas', 'vineta', 'sat', 'contraste', 'brillo']) gl.uniform1f(U[n], preset[n]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.globalAlpha = 1 - preset.estela; ctx.drawImage(gc, 0, 0); ctx.globalAlpha = 1; letras(t);
  if (grabador) $('reloj').textContent = mmss((t - desde) / 1000).replace(/^0:/, '');
}

// ---------- cámara y micrófono ----------
function falla(e) {
  const x = { NotAllowedError: 'No tengo permiso para usar la cámara. En el iPhone: Ajustes, Apps, Safari, Cámara y Micrófono, "Permitir". Después volvé y tocá de nuevo.', NotFoundError: 'No encuentro ninguna cámara en este aparato.', NotReadableError: 'Otra app está usando la cámara. Cerrala y tocá de nuevo.' }[e.name];
  $('mensaje').textContent = x || (!window.isSecureContext ? 'La cámara solo anda si la página se abre con https.' : 'La cámara no arrancó. Tocá de nuevo.'); $('encender').textContent = 'probar de nuevo'; $('inicio').hidden = false; $('rec').disabled = true; console.warn(e);
}
async function abre() {
  if (abriendo) return false; abriendo = true;
  try {
    if (!gl) throw Error('sin webgl'); if (!navigator.mediaDevices) throw Error('sin camara');
    flujo?.getTracks().forEach(p => p.stop()); flujo = null;
    const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: lado }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    video.srcObject = f; await video.play(); flujo = f; microfono();
    f.getVideoTracks()[0].addEventListener('ended', () => { if (flujo === f) { corta(); flujo = null; $('mensaje').textContent = 'La cámara se apagó.'; $('encender').textContent = 'encender de nuevo'; $('inicio').hidden = false; $('rec').disabled = true; } });
    const c = f.getVideoTracks()[0].getCapabilities?.() || {}; $('luz').hidden = !c.torch; $('luz').setAttribute('aria-pressed', 'false');
    $('inicio').hidden = true; $('rec').disabled = false; return true;
  } catch (e) { falla(e); return false; } finally { abriendo = false; }
}
function microfono() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!audio) {
    const c = new A(), g = c.createBiquadFilter(), ag = c.createBiquadFilter(), sale = c.createMediaStreamDestination(), so = c.createGain(), n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; g.type = 'highpass'; ag.type = 'lowpass'; g.connect(ag).connect(sale); n.connect(so).connect(sale); n.start(); audio = { c, g, ag, so, sale, fuente: null };
  }
  audio.c.resume?.(); audio.fuente?.disconnect(); audio.fuente = null; if (flujo.getAudioTracks().length) { audio.fuente = audio.c.createMediaStreamSource(new MediaStream(flujo.getAudioTracks())); audio.fuente.connect(audio.g); } tono();
}
function tono() { if (!audio) return; const [a, b, s] = preset.audio; audio.g.frequency.value = a; audio.ag.frequency.value = Math.min(b, audio.c.sampleRate / 2 - 100); audio.so.gain.value = s; }

// ---------- grabar ----------
const conReloj = () => ['cam', 'vhs'].includes(preset.osd);   // esos ya muestran el tiempo en la imagen
function graba() {
  const tipo = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
  if (!tipo || !pantalla.captureStream) { avisaVisor('Este navegador no puede grabar. Actualizá el iPhone.'); return; }
  const s = pantalla.captureStream(30); audio?.sale.stream.getAudioTracks().forEach(p => s.addTrack(p));
  const partes = [], g = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 });
  g.ondataavailable = e => e.data.size && partes.push(e.data);
  g.onstop = () => { s.getVideoTracks().forEach(p => p.stop()); if (partes.length) muestra(new Blob(partes, { type: tipo.split(';')[0] })); };
  g.start(1000); grabador = g; desde = performance.now(); $('rec').classList.add('graba'); $('rec').setAttribute('aria-label', 'parar'); $('estado').hidden = conReloj(); for (const b of ['formato', 'girar']) $(b).disabled = true;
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
function ponDia(d) { dia = d; anota('dia', d); $('fecha').textContent = d === 'hoy' ? 'fecha: hoy' : d === 'no' ? 'sin fecha' : 'fecha: ' + d.split('-').reverse().join('/'); $('cuando').close(); }
$('fecha').onclick = () => { $('dia').value = /^\d/.test(dia) ? dia : '1996-07-20'; $('cuando').showModal(); };
$('hoy').onclick = () => ponDia('hoy'); $('sinfecha').onclick = () => ponDia('no'); $('usar').onclick = () => $('dia').value && ponDia($('dia').value);
function elige(p) { preset = p; if (grabador) $('estado').hidden = conReloj(); anota('casete', p.id); tono(); document.querySelectorAll('.cas').forEach(b => { const s = b.dataset.id === p.id; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; }); }
for (const p of P) { const b = document.createElement('button'); b.className = 'cas'; b.dataset.id = p.id; b.setAttribute('role', 'radio'); b.style.setProperty('--color', p.color); b.style.setProperty('--papel', p.papel); const e = document.createElement('span'); e.className = 'eti'; e.textContent = p.nombre; const d = document.createElement('small'); d.textContent = p.detalle; e.append(d); b.append(e); b.onclick = () => { elige(p); b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }; $('estante').append(b); }
$('estante').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (P.indexOf(preset) + d + P.length) % P.length; elige(P[i]); $('estante').children[i].focus(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) corta(); else if (flujo && flujo.getVideoTracks()[0].readyState !== 'live') abre(); else { video.play().catch(() => {}); audio?.c.resume?.(); } });
elige(preset); medidas(); ponDia(dia); document.fonts?.load('40px VT323'); requestAnimationFrame(cuadro);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
