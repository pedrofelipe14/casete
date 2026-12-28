// casete: cámara -> filtro (WebGL) -> cuadro final (canvas 2D) -> grabación
(() => {
const $ = id => document.getElementById(id), P = window.PRESETS;
const pantalla = $('pantalla'), ctx = pantalla.getContext('2d', { alpha: false });
const gc = document.createElement('canvas'), gl = gc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.autoplay = true;
const lee = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, anota = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let preset = P.find(p => p.id === lee('casete', 'handi')) || P[0], formato = lee('formato', '9:16');
let flujo = null, lado = 'environment', zoom = 1, dz = 0, grabador = null, desde = 0, ultimo = 0, toma = null, audio = null, vela = null, abriendo = false;

// ---------- filtro ----------
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D t,b;uniform vec2 crop,res;
uniform float T,espejo,suave,color,brillo,calor,negros,crema,contraste,sat,grano,vineta;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 m(vec2 p){p=(clamp(p,.001,.999)-.5)*crop+.5;if(espejo>.5)p.x=1.-p.x;return p;}
float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec3 o=texture2D(t,m(v)).rgb;if(sat==1.&&suave==0.){gl_FragColor=vec4(o,1.);return;}
 vec2 e=vec2(res.y/res.x,1.)*sqrt(res.x/res.y)/620.;
 // definicion de cinta: la luz se ablanda un poco, el color bastante mas (como en Hi8)
 float y=0.,w=0.;vec3 c=vec3(0.);float cw=0.;
 for(int i=-2;i<=2;i++)for(int j=-1;j<=1;j++){vec2 k=vec2(float(i),float(j));float g=exp(-dot(k,k)*.55);vec3 q=texture2D(t,m(v+k*e*suave*.8)).rgb;y+=Y(q)*g;w+=g;vec3 z=texture2D(t,m(v+k*e*vec2(3.,1.6)*color)).rgb;float gc=exp(-dot(k,k)*.25);c+=(z-Y(z))*gc;cw+=gc;}
 y/=w;c/=cw;
 // resplandor: copia muy chica de la imagen, ampliada
 vec3 a=vec3(0.);float aw=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 k=vec2(float(i),float(j));float g=exp(-dot(k,k)*.35);a+=texture2D(b,m(v+k*vec2(.012*res.y/res.x,.012))).rgb*g;aw+=g;}a/=aw;
 o=y+c*sat;
 vec3 luces=smoothstep(.42,1.,a)*a;o+=luces*vec3(1.,.80,.56)*brillo*.42*(1.-.55*o);o=mix(o,a,brillo*.10);
 // calor: ambar en medios y claros, marron en las sombras
 float l=Y(o);vec3 cal=vec3(1.+.085*calor,1.+.012*calor,1.-.135*calor);o*=cal;o.r+=.05*calor*max(o.g-o.b,0.);o*=l/max(Y(o),.001)*.6+.4;
 o=(o-.5)*contraste+.5;
 vec3 al=.68+.32*(1.-exp(-max(o-.68,0.)/.32));o=mix(o,mix(o,al,step(.68,o)),crema);
 o=max(o,0.);o=o*(1.-negros)+negros*vec3(1.12,.94,.80+.1*(1.-min(calor,1.)));
 vec2 gp=floor(gl_FragCoord.xy/1.5);float n=h(gp+floor(T*30.)*vec2(17.,31.))+h(gp*1.7+floor(T*30.)*vec2(7.,13.))-1.;o+=n*grano*(1.1-.7*l);
 vec2 d=(v-.5)*1.25;o*=1.-vineta*smoothstep(.12,.9,dot(d,d));
 gl_FragColor=vec4(clamp(o,0.,1.),1.);}`;
const U = {};
if (gl) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  for (const u of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const n of 't b crop res T espejo suave color brillo calor negros crema contraste sat grano vineta'.split(' ')) U[n] = gl.getUniformLocation(pr, n);
  gl.uniform1i(U.t, 0); gl.uniform1i(U.b, 1);
}
const TAM = { '9:16': [720, 1280], '4:3': [960, 720], '1:1': [960, 960] };
function medidas() { const [w, h] = TAM[formato] || TAM['9:16']; for (const c of [pantalla, gc]) { c.width = w; c.height = h; } ctx.fillStyle = '#0b0c0d'; ctx.fillRect(0, 0, w, h); $('formato').textContent = formato; }

const dd = n => String(n).padStart(2, '0'), mmss = s => `${Math.floor(s / 60)}:${dd(Math.floor(s) % 60)}`;
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, medio = lienzo(256, 256), chico = lienzo(48, 48), mx = medio.getContext('2d'), cx2 = chico.getContext('2d');
// ---------- cuadro ----------
function cuadro(t) {
  requestAnimationFrame(cuadro);
  if (dz) { zoom = Math.min(8, Math.max(1, zoom * (1 + dz * .018))); muestraZoom(); }
  if (!flujo || video.readyState < 2 || !video.videoWidth || t - ultimo < 1000 / preset.fps - 5) return;
  ultimo = t; const W = pantalla.width, H = pantalla.height, va = video.videoWidth / video.videoHeight, a = W / H, cx = (va > a ? a / va : 1) / zoom, cy = (va > a ? 1 : va / a) / zoom;
  gl.viewport(0, 0, W, H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
  mx.drawImage(video, 0, 0, 256, 256); cx2.drawImage(medio, 0, 0, 48, 48); gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, chico); gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(U.crop, cx, cy); gl.uniform2f(U.res, W, H); gl.uniform1f(U.T, (t / 1000) % 600); gl.uniform1f(U.espejo, lado === 'user' ? 1 : 0);
  for (const n of ['suave', 'color', 'brillo', 'calor', 'negros', 'crema', 'contraste', 'sat', 'grano', 'vineta']) gl.uniform1f(U[n], preset[n]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    const c = new A(), g = c.createBiquadFilter(), ag = c.createBiquadFilter(), sale = c.createMediaStreamDestination();
    g.type = 'highpass'; ag.type = 'lowpass'; g.connect(ag).connect(sale); audio = { c, g, ag, sale, fuente: null };
  }
  audio.c.resume?.(); audio.fuente?.disconnect(); audio.fuente = null; if (flujo.getAudioTracks().length) { audio.fuente = audio.c.createMediaStreamSource(new MediaStream(flujo.getAudioTracks())); audio.fuente.connect(audio.g); } tono();
}
function tono() { if (!audio) return; const [a, b] = preset.audio; audio.g.frequency.value = a; audio.ag.frequency.value = Math.min(b, audio.c.sampleRate / 2 - 100); }

// ---------- grabar ----------
function graba() {
  const tipo = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
  if (!tipo || !pantalla.captureStream) { avisaVisor('Este navegador no puede grabar. Actualizá el iPhone.'); return; }
  const s = pantalla.captureStream(30); audio?.sale.stream.getAudioTracks().forEach(p => s.addTrack(p));
  const partes = [], g = new MediaRecorder(s, { mimeType: tipo, videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 });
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
