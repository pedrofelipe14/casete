// filmadora: simula cómo ve una cámara de cinta. Lente y sensor -> automáticos (luz, color, foco) -> señal de video.
window.Filmadora = (gc) => {
  const gl = gc.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!gl) return null;
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}', CAB = 'precision highp float;varying vec2 v;';
  // 1. sensor: junta la luz en pocos puntos (unas 480 líneas). La luz se suma de verdad (lineal), con iris, balance de blancos y foco.
  const SENSOR = CAB + `uniform sampler2D t,ant;uniform vec2 crop,px;uniform vec3 gan;uniform float espejo,foco,estela;
  vec3 s(vec2 k){vec2 p=(clamp(v+k*px,.001,.999)-.5)*crop+.5;if(espejo>.5)p.x=1.-p.x;return pow(texture2D(t,p).rgb,vec3(2.2));}
  void main(){float r=.42+foco;vec3 c=vec3(0.);
   for(int i=0;i<12;i++){float f=float(i),g=sqrt((f+.5)/12.)*r,a=f*2.39996;c+=s(vec2(cos(a),sin(a))*g);}
   c=pow(min(c/12.*gan/1.6,1.),vec3(1./2.2));gl_FragColor=vec4(mix(c,texture2D(ant,v).rgb,estela),1.);}`;
  const ACHICA = CAB + `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++)c+=texture2D(t,v+(vec2(float(i),float(j))-1.5)*px*2.).rgb;gl_FragColor=vec4(c/16.,1.);}`;
  // 2. señal: poco detalle, menos color todavía, realce de bordes, medio cuadro por vez, blancos que se queman
  const SENAL = CAB + `uniform sampler2D t,b1,b2;uniform vec2 px;uniform float campo,paso,semilla,luma,croma,filo,quema,negros,contraste,sat,brillo,ruido,vineta,rango,media;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){p+=semilla;vec2 i=floor(p),f=fract(p);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y)-.5;}
  float Y(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){
   float p=(v.y/px.y-.5*paso-campo)/paso,i=floor(p),fr=p-i,ya=(i*paso+campo+.5*paso)*px.y,yb=ya+paso*px.y;
   float tb=(h(vec2(floor(v.y/px.y/paso),semilla))-.5)*.30*croma*px.x,X=v.x+tb,y=0.,w=0.,z=0.,zw=0.,cw=0.;vec2 c=vec2(0.);
   for(int k=-4;k<=4;k++){float f=float(k),x=X+f*luma*px.x;
    float q=mix(Y(texture2D(t,vec2(x,ya)).rgb),Y(texture2D(t,vec2(x,yb)).rgb),fr);
    float g=exp(-f*f/1.7),e=exp(-f*f/11.);y+=q*g;w+=g;z+=q*e;zw+=e;
    vec3 o=texture2D(t,vec2(X+(f*3.-2.2)*px.x*croma,mix(ya,yb,fr)+px.y*1.5*croma)).rgb;float l=Y(o),gc=exp(-f*f/8.);c+=vec2(o.b-l,o.r-l)*gc;cw+=gc;}
   y/=w;z/=zw;c/=cw;float vy=.5*(Y(texture2D(t,vec2(X,ya-2.2*px.y)).rgb)+Y(texture2D(t,vec2(X,yb+2.2*px.y)).rgb));
   // realce electronico: contornos claros y oscuros alrededor de las cosas
   float r=(y-z)*1.9+(y-vy)*.55;r=sign(r)*max(abs(r)-.006,0.);y+=clamp(r*filo,-.13,.16);y=pow(max(y,0.)*1.238,.93);c*=1.238*sat;
   // el celular empareja luces y sombras por zonas; una filmadora no: lo deshace con la luz de alrededor
   float zona=Y(texture2D(b2,v).rgb)*.75+Y(texture2D(b1,v).rgb)*.25,k=pow(clamp(zona/max(media,.05),.3,1.45),rango);y*=k;c*=mix(1.,k,.6);
   // color de tubo: los colores fuertes se achatan, los verdes tiran a oliva y el rojo no grita
   c/=1.+1.5*length(c);c.y+=.10*max(-c.y,0.)*step(c.x,0.);c.x*=c.x<0.?.88:1.;
   vec3 luz=max(texture2D(b1,v).rgb*.6+texture2D(b2,v).rgb*.6-.50,0.);
   y=(y*quema-.44)*contraste+.44+Y(luz)*brillo*.55;c+=vec2(luz.b-Y(luz),luz.r-Y(luz)+Y(luz)*.10)*brillo;
   vec2 g=vec2(v.x/px.x,floor(v.y/px.y/paso));float som=1.15-.75*clamp(y,0.,1.);
   y+=(n(g*vec2(.62,1.))+.5*n(g*vec2(.3,1.)+90.))*ruido*2.*som;c+=vec2(n(g*vec2(.12,.5)+30.),n(g*vec2(.12,.5)+60.))*ruido*1.5*som;
   y=y<.80?y:.80+.21*(1.-exp(-(y-.80)/.17));y=max(y,0.);float bl=smoothstep(.80,1.0,y);c*=1.-.6*bl;c+=vec2(-.028,.012)*bl;c*=smoothstep(-.02,.10,y);
   y=y*(1.-negros)+negros;vec3 o=vec3(y+c.y,y-(.299*c.y+.114*c.x)/.587,y+c.x);
   vec2 d=(v-.5)*1.25;gl_FragColor=vec4(clamp(o*(1.-vineta*smoothstep(.12,.9,dot(d,d))),0.,1.),1.);}`;
  const LIMPIO = CAB + `uniform sampler2D t;uniform vec2 crop;uniform float espejo;void main(){vec2 p=(v-.5)*crop+.5;if(espejo>.5)p.x=1.-p.x;gl_FragColor=vec4(texture2D(t,p).rgb,1.);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  const arma = fs => { const p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const pS = arma(SENSOR), pA = arma(ACHICA), pV = arma(SENAL), pL = arma(LIMPIO);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; };
  const hoja = (w, h) => { const t = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const cam = tex(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  let A = null, B, b1, b2, ojo, nueva = true;
  const pone = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  const pinta = (pr, dest, uni) => { gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.f : null); gl.viewport(0, 0, dest ? dest.w : gc.width, dest ? dest.h : gc.height); for (const k in uni) { const x = uni[k], l = pr.u[k]; if (l === undefined) continue; if (k === 't' || k === 'ant' || k === 'b1' || k === 'b2') gl.uniform1i(l, x); else if (x.length === 3) gl.uniform3fv(l, x); else if (x.length === 2) gl.uniform2fv(l, x); else gl.uniform1f(l, x); } gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function medidas() {
    for (const x of [A, B, b1, b2]) if (x) { gl.deleteFramebuffer(x.f); gl.deleteTexture(x.t); }
    const e = 480 / Math.min(gc.width, gc.height), w = Math.round(gc.width * e), h = Math.round(gc.height * e), q = n => Math.max(4, Math.round(n));
    A = hoja(w, h); B = hoja(w, h); b1 = hoja(q(w / 8), q(h / 8)); b2 = hoja(q(w / 32), q(h / 32)); ojo = new Uint8Array(b2.w * b2.h * 4); nueva = true;
  }
  // automáticos: miran la imagen unas 10 veces por segundo y corrigen despacio, como el iris y el motor de foco de verdad
  const est = { luz: 1, meta: 1, ca: [1, 1], cl: [1, 1], cr: [1, 1], osc: 0, antes: null, foco: -9, ult: 0, vuelta: 0, campo: 0, gan: [1, 1, 1] };
  const acota = (x, a, b) => Math.min(b, Math.max(a, x)), sigue = (a, b, dt, s) => a + (b - a) * (1 - Math.exp(-dt / Math.max(s, .01)));
  function mira(t) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, b2.f); gl.readPixels(0, 0, b2.w, b2.h, gl.RGBA, gl.UNSIGNED_BYTE, ojo);
    let r = 0, g = 0, b = 0, l = 0, s = 0, dif = 0; const Y = new Float32Array(b2.w * b2.h), lin = x => 1.6 * Math.pow(x / 255, 2.2);
    for (let i = 0; i < Y.length; i++) { const x = (i % b2.w + .5) / b2.w - .5, y = Math.floor(i / b2.w + .001) / b2.h - .5, p = 1.6 - 2.2 * Math.hypot(x, y), R = lin(ojo[i * 4]), G = lin(ojo[i * 4 + 1]), Bz = lin(ojo[i * 4 + 2]), w = Math.max(.15, p); r += R; g += G; b += Bz; l += (R * .3 + G * .59 + Bz * .11) * w; s += w; Y[i] = Math.sqrt(R * .3 + G * .59 + Bz * .11); if (est.antes?.length === Y.length) dif += Math.abs(Y[i] - est.antes[i]); }
    const [gr, gg, gb] = est.gan, cruda = l / s / est.luz; est.meta = acota(Math.pow(.125 / Math.max(cruda, .004), .5), .7, 2.6); est.media = sigue(est.media || .4, Math.pow(l / s / 1.6, 1 / 2.2), .1, .5); est.oscuro = 1 - acota((cruda - .015) / .11, 0, 1);
    est.cr = [acota((r / gr) / Math.max(g / gg, .001), .6, 1.7), acota((b / gb) / Math.max(g / gg, .001), .5, 1.7)];
    if (est.antes?.length === Y.length && dif / Y.length > .085 && t - est.foco > 3) est.foco = t; est.antes = Y;
  }
  function cuadro(video, o) { // o: { p: preset, t: segundos, crop, espejo, zumba: velocidad del zoom, rapido }
    const { p, t } = o; pone(0, cam); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    if (p.limpio) { pinta(pL, null, { t: 0, crop: o.crop, espejo: o.espejo }); nueva = true; return; }
    const dt = acota(t - est.ult, 0, .1), arranca = nueva; est.ult = t;
    est.luz = arranca ? est.meta : sigue(est.luz, est.meta, dt, p.iris); est.osc = sigue(est.osc, est.oscuro || 0, dt, .6);
    const k = p.calor, gan = [0, 1].map(i => { est.ca[i] = sigue(est.ca[i], est.cr[i], dt, .25); est.cl[i] = arranca ? est.cr[i] : sigue(est.cl[i], est.cr[i], dt, p.blancos); return acota(Math.pow(est.ca[i], .16) * Math.pow(est.ca[i] / est.cl[i], .35), .86, 1.16); });
    est.gan = [gan[0] * (1 + .13 * k), 1 + .02 * k, gan[1] * (1 - .20 * k)];
    const f = t - est.foco, onda = f < .5 ? Math.sin(Math.PI * f / .5) : f < .95 ? .35 * Math.sin(Math.PI * (f - .5) / .45) : 0, foco = p.foco * (3 * Math.max(0, onda) + 1.1 * Math.min(1, Math.abs(o.zumba) * 2));
    pone(1, B.t); const px = [1 / A.w, 1 / A.h];
    pinta(pS, A, { t: 0, ant: 1, crop: o.crop, espejo: o.espejo, px, gan: est.gan.map(x => x * est.luz), foco, estela: arranca ? 0 : Math.min(.55, p.estela * (1 + 1.2 * est.osc)) });
    pone(0, A.t); pinta(pA, b1, { t: 0, px }); pone(0, b1.t); pinta(pA, b2, { t: 0, px: [1 / b1.w, 1 / b1.h] });
    if (est.vuelta++ % (o.rapido ? 6 : 3) === 0) mira(t);
    est.campo ^= 1; const campos = p.campos && o.rapido;
    pone(0, A.t); pone(1, b1.t); pone(2, b2.t);
    pinta(pV, null, { ...p, t: 0, b1: 1, b2: 2, px, paso: campos ? 2 : 1, campo: campos ? est.campo : 0, semilla: Math.floor(Math.random() * 900), media: est.media || .4, ruido: p.ruido * (1 + 2.2 * est.osc) });
    [A, B] = [B, A]; nueva = false;
  }
  return { medidas, cuadro, est, enfoca: t => { est.foco = t; } };
};
