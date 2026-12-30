import * as C from './cara.js';
import * as J from './juego.js';
import * as K from './color.js';

const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const dormir = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Almacén: solo en este navegador ---------- */
let fichas = [];
try { fichas = JSON.parse(localStorage.getItem('caras') || '[]'); } catch {}
let F = null; // ficha abierta
function guardar() {
  try { localStorage.setItem('caras', JSON.stringify(fichas)); }
  catch { avisar('No queda sitio para guardar. Borra alguna cara antigua.'); }
}

let tAviso;
function avisar(t) {
  $('#aviso').textContent = t; $('#aviso').hidden = false;
  clearTimeout(tAviso); tAviso = setTimeout(() => $('#aviso').hidden = true, 5500);
}
const esperar = t => { $('#espera').hidden = !t; if (t) $('#espera p').textContent = t; };
function ver(id) {
  for (const v of document.querySelectorAll('.vista')) v.hidden = v.id !== id;
  scrollTo(0, 0);
  if (id === 'inicio') pintarInicio();
}

/* ---------- Cara 3D ---------- */
const TRI = [];
for (let i = 0; i + 2 < C.TRIANGULOS.length; i += 3) TRI.push([C.TRIANGULOS[i].start, C.TRIANGULOS[i + 1].start, C.TRIANGULOS[i + 2].start]);
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

function cara3d(lienzo, P, tinte = [150, 225, 195], tam = .62) {
  let giro = -.45, manual = false, x0;
  const ctx = lienzo.getContext('2d');
  const pintar = () => {
    const w = lienzo.clientWidth, h = lienzo.clientHeight, k = Math.min(devicePixelRatio, 2);
    if (!w) return;
    if (lienzo.width !== (w * k | 0)) { lienzo.width = w * k | 0; lienzo.height = h * k | 0; }
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h);
    const s = Math.min(w, h) * tam, c = Math.cos(giro), n = Math.sin(giro);
    const q = P.map(p => { const z = p[2] + .12; return [w / 2 + (p[0] * c + z * n) * s, h / 2 - (p[1] + .2) * s, -p[0] * n + z * c]; });
    TRI.map(t => {
      const [a, b, d] = t.map(i => q[i]);
      const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * s], v = [d[0] - a[0], d[1] - a[1], (d[2] - a[2]) * s];
      let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...N) || 1; N = N.map(x => x / l); if (N[2] < 0) N = N.map(x => -x);
      return { a, b, d, z: a[2] + b[2] + d[2], luz: Math.max(0, -.45 * N[0] - .55 * N[1] + .7 * N[2]) };
    }).sort((a, b) => a.z - b.z).forEach(({ a, b, d, luz }) => {
      const f = .28 + .78 * luz;
      ctx.fillStyle = ctx.strokeStyle = `rgb(${tinte.map(v => Math.min(255, v * f) | 0)})`;
      ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
  };
  lienzo.onpointerdown = e => { manual = true; x0 = e.clientX; lienzo.setPointerCapture(e.pointerId); };
  lienzo.onpointermove = e => { if (e.buttons) { giro += (e.clientX - x0) / 120; x0 = e.clientX; pintar(); } };
  new ResizeObserver(pintar).observe(lienzo);
  const vuelta = t => {
    if (!lienzo.isConnected || manual) return;
    if (lienzo.clientWidth) { giro = Math.sin(t / 2600) * .75; pintar(); }
    requestAnimationFrame(vuelta);
  };
  pintar(); if (!quieto) requestAnimationFrame(vuelta);
}

/* ---------- Inicio ---------- */
let heroe;
function pintarInicio() {
  if (!heroe) { heroe = true; cara3d($('#heroe'), J.caraMedia(), [225, 255, 240], .74); }
  $('#guardadas').hidden = !fichas.length;
  $('#guardadas ul').innerHTML = fichas.map(f => `<li><button data-abrir="${f.id}"><img src="${f.fotos.frente}" alt="">${esc(f.nombre)}</button><button data-borrar="${f.id}" aria-label="Borrar ${esc(f.nombre)}">Borrar</button></li>`).join('');
}
$('#guardadas').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.abrir) return abrir(fichas.find(f => f.id == b.dataset.abrir));
  if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; return; }
  fichas = fichas.filter(f => f.id != b.dataset.borrar); guardar(); pintarInicio();
};

function elegirArchivos() {
  return new Promise(r => {
    const i = $('#archivo'); i.value = '';
    i.onchange = () => r([...i.files]); i.oncancel = () => r([]); i.click();
  });
}
async function aLienzo(archivo, max = 1600) {
  const b = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = b.width * k; c.height = b.height * k;
  c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
  return c;
}
function recortar(foto, x, y, lado, sal = 320) {
  const c = document.createElement('canvas'); c.width = c.height = sal;
  c.getContext('2d').drawImage(foto, x - lado / 2, y - lado / 2, lado, lado, 0, 0, sal, sal);
  return c;
}
const jpg = (...a) => recortar(...a).toDataURL('image/jpeg', .8);
const anchoCara = v => Math.hypot(v.l[454][0] - v.l[234][0], v.l[454][1] - v.l[234][1]);

async function motor(texto = 'Preparando el escáner. La primera vez tarda un poco más.') {
  esperar(texto);
  await dormir(30);
  try { await C.cargarMalla(); }
  catch (e) { console.error(e); throw new Error('No se ha podido cargar el escáner. Revisa la conexión y recarga la página.'); }
}

/* ---------- Escáner en directo ---------- */
const POSES = {
  frente: { n: 18, texto: 'Mirada al frente, serio y con la boca cerrada', ok: v => Math.abs(v.giro) < 7 && Math.abs(v.cabeceo) < 13 },
  lado: { n: 5, texto: 'Gira despacio la cabeza hacia un lado', ok: v => Math.abs(v.giro) > 30 && Math.abs(v.giro) < 60 },
  tele: { n: 12, texto: 'Encuadra de frente la cara de tu Pro en la pantalla', ok: v => Math.abs(v.giro) < 9 },
};
let camara, frontal = true, cancelado;

async function abrirCamara() {
  camara?.getTracks().forEach(t => t.stop());
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no deja usar la cámara aquí. Abre la página con https o usa fotos.');
  try {
    camara = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: frontal ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 960 } } });
  } catch (e) {
    throw new Error(e.name === 'NotAllowedError' ? 'La cámara está bloqueada. Dale permiso en el navegador o usa fotos.' : 'No encuentro ninguna cámara. Puedes usar fotos.');
  }
  const v = $('#video'); v.srcObject = camara; await v.play();
  for (const q of [v, $('#malla')]) q.classList.toggle('espejo', frontal);
}
function cerrarCamara() { camara?.getTracks().forEach(t => t.stop()); camara = null; $('#video').srcObject = null; }
$('#salir').onclick = () => { cancelado = true; };
$('#girar').onclick = () => { frontal = !frontal; abrirCamara().catch(e => { avisar(e.message); frontal = !frontal; }); };
document.addEventListener('visibilitychange', () => { if (document.hidden && camara) cancelado = true; });

function pega(v, pose) {
  const an = anchoCara(v), corto = Math.min(v.W, v.H), g = v.gestos;
  const x = v.l[4][0] / v.W, y = v.l[4][1] / v.H;
  if (pose === 'tele') return an < corto * .16 ? 'Acércate más a la pantalla' : POSES.tele.ok(v) ? '' : 'Ponte justo delante de la pantalla';
  const ancho = pose === 'frente' ? an : Math.hypot(v.l[10][0] - v.l[152][0], v.l[10][1] - v.l[152][1]) * .82;
  if (ancho < corto * .2) return 'Acércate un poco';
  if (ancho > corto * .42) return 'Aléjate: estira el brazo, de cerca la cara se deforma';
  if (x < .22 || x > .78 || y < .2 || y > .8) return 'Centra la cara en el óvalo';
  if (g.jawOpen > .12) return 'Cierra la boca';
  if (pose === 'frente') {
    if ((g.mouthSmileLeft + g.mouthSmileRight) / 2 > .45) return 'Sin sonreír';
    if ((g.eyeBlinkLeft + g.eyeBlinkRight) / 2 > .55) return 'Abre los ojos';
    if (v.cabeceo > 13) return 'Baja un poco la barbilla';
    if (v.cabeceo < -13) return 'Sube un poco la barbilla';
  }
  if (!POSES[pose].ok(v)) {
    if (pose === 'frente') return 'Mira de frente a la cámara';
    if (Math.abs(v.giro) > 60) return 'Te has pasado, vuelve un poco';
    return POSES[pose].texto;
  }
  return '';
}

let medidorLuz;
function luz(video) {
  medidorLuz ??= Object.assign(document.createElement('canvas'), { width: 24, height: 24 });
  const c = medidorLuz.getContext('2d', { willReadFrequently: true });
  c.drawImage(video, video.videoWidth * .3, video.videoHeight * .25, video.videoWidth * .4, video.videoHeight * .5, 0, 0, 24, 24);
  const d = c.getImageData(0, 0, 24, 24).data; let s = 0;
  for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
  return s / 576;
}

async function escanear(poses) {
  await motor();
  esperar('Abriendo la cámara');
  cancelado = false;
  try { await abrirCamara(); } finally { esperar(''); }
  ver('escaner');
  const video = $('#video'), malla = $('#malla'), ctx = malla.getContext('2d');
  const vistas = [], fotos = {};
  let bloqueo; try { bloqueo = await navigator.wakeLock?.request('screen'); } catch {}
  try {
    for (const [n, pose] of poses.entries()) {
      $('#paso').textContent = poses.length > 1 ? `Toma ${n + 1} de ${poses.length}` : '';
      let hechas = 0, mejor = -1, ultimo = -1, buenas = 0;
      while (hechas < POSES[pose].n) {
        await new Promise(requestAnimationFrame);
        if (cancelado) return null;
        if (!video.videoWidth || video.currentTime === ultimo) continue;
        ultimo = video.currentTime;
        const v = await C.detectar(video, { video: true, lente: pose === 'tele' ? null : 'movil' });
        malla.width = video.videoWidth; malla.height = video.videoHeight;
        let texto = v ? pega(v, pose) : pose === 'tele' ? POSES.tele.texto : 'No veo ninguna cara';
        if (v && !texto && pose !== 'tele' && luz(video) < 55) texto = 'Hay poca luz, busca un sitio más claro';
        if (v) {
          ctx.strokeStyle = texto ? 'rgba(255,255,255,.35)' : 'rgba(18,242,123,.75)'; ctx.lineWidth = Math.max(1, v.W / 640); ctx.beginPath();
          for (const { start: a, end: b } of texto ? C.CONTORNOS : C.TRIANGULOS) { ctx.moveTo(...v.l[a]); ctx.lineTo(...v.l[b]); }
          ctx.stroke();
        }
        buenas = texto ? 0 : buenas + 1;
        $('#orden').textContent = texto || 'Quieto un momento';
        if (buenas > 3) {
          hechas++;
          vistas.push({ p: v.p, R: v.R, giro: v.giro });
          const nota = pose === 'frente' || pose === 'tele' ? 10 - Math.abs(v.giro) : 100 - Math.abs(Math.abs(v.giro) - 42);
          if (nota > mejor) {
            mejor = nota;
            const c = document.createElement('canvas'); c.width = v.W; c.height = v.H; c.getContext('2d').drawImage(video, 0, 0);
            fotos[pose] = { foto: c, v };
          }
        }
        $('#avance').setAttribute('stroke-dasharray', `${hechas / POSES[pose].n * 100} 100`);
      }
      navigator.vibrate?.(90);
    }
    return { vistas, fotos };
  } finally { bloqueo?.release?.(); cerrarCamara(); }
}

/* ---------- Crear la ficha ---------- */
async function crearFicha({ vistas, fotos }) {
  esperar('Midiendo la cara');
  await dormir(30);
  const P = C.reconstruir(vistas), m = C.medir(P);
  const { foto, v } = fotos.frente;
  esperar('Mirando piel, ojos y pelo');
  await dormir(30);
  await C.cargarSegmentador();
  const color = K.analizarColor(foto, v), an = anchoCara(v), l = v.l;
  const zona = (ids, k) => { const x = ids.reduce((s, i) => s + l[i][0], 0) / ids.length, y = ids.reduce((s, i) => s + l[i][1], 0) / ids.length; return jpg(foto, x, y, an * k, 200); };
  const f = {
    id: Date.now(), nombre: 'Cara ' + (fichas.length + 1), m, color,
    P: P.map(p => p.map(x => Math.round(x * 1000) / 1000)),
    fotos: {
      frente: jpg(foto, l[4][0], l[168][1], an * 1.75, 360),
      Frente: zona([151], 1), Mandíbula: zona([17, 152], 1.1), Mejillas: zona([4], 1.05), Mentón: zona([199], .7),
      Ojos: zona([168], .85), 'Arco superciliar': zona([9, 168], .9), Nariz: zona([4, 5], .6), Boca: zona([13, 14], .6),
    },
    fijos: {}, hechos: {}, numeros: {}, rondas: [],
  };
  const lado = fotos.lado;
  if (lado) {
    const L = lado.v.l, alto = Math.hypot(L[10][0] - L[152][0], L[10][1] - L[152][1]);
    const oreja = L[lado.v.giro > 0 ? 234 : 454];
    f.fotos.Orejas = jpg(lado.foto, oreja[0] + (lado.v.giro > 0 ? -1 : 1) * alto * .06, oreja[1], alto * .65, 200);
    f.fotos.perfil = jpg(lado.foto, L[6][0] + (oreja[0] - L[6][0]) / 2, L[168][1], alto * 1.45, 360);
  }
  f.valores = Object.fromEntries(J.CONTROLES.map(c => [c.id, J.inicial(m, c)]));
  fichas.unshift(f); guardar(); esperar('');
  abrir(f);
}

async function conErrores(f) {
  try { await f(); } catch (e) { console.error(e); esperar(''); cerrarCamara(); ver(F ? 'ficha' : 'inicio'); avisar(e.message || 'Algo ha fallado. Prueba otra vez.'); }
}
$('#escanear').onclick = () => conErrores(async () => {
  F = null;
  const r = await escanear(['frente', 'lado']);
  if (r) await crearFicha(r); else ver('inicio');
});
$('#fotos').onclick = () => conErrores(async () => {
  F = null;
  const archivos = await elegirArchivos(); if (!archivos.length) return;
  await motor('Mirando las fotos');
  const vistas = [], fotos = {};
  for (const a of archivos.slice(0, 8)) {
    const foto = await aLienzo(a), v = await C.detectar(foto);
    if (!v || Math.abs(v.giro) > 65) continue;
    vistas.push({ p: v.p, R: v.R, giro: v.giro });
    const pose = Math.abs(v.giro) < 20 ? 'frente' : 'lado';
    if (!fotos[pose] || (pose === 'frente' && Math.abs(v.giro) < Math.abs(fotos.frente.v.giro))) fotos[pose] = { foto, v };
  }
  if (!fotos.frente) throw new Error('Necesito al menos una foto de frente, con la cara bien visible.');
  const g = fotos.frente.v.gestos, sonrie = (g.mouthSmileLeft + g.mouthSmileRight) / 2 > .45;
  await crearFicha({ vistas, fotos });
  if (sonrie) avisar('En la foto sonríe, y eso ensancha boca y nariz. Con una foto seria saldrá mejor.');
});

/* ---------- Ficha ---------- */
let pestana = 'Piel';
const PESTANAS = ['Piel', 'Cabeza', 'Cara', 'Pelo', 'Creación', 'Comparar'];
function abrir(f) {
  F = f; pestana = 'Piel'; ver('ficha');
  $('#ficha').innerHTML = `<div class="cab"><div class="fila"><button id="volver">Volver</button><input id="nombre" aria-label="Nombre" maxlength="30" value="${esc(f.nombre)}"><button id="copiar">Copiar todo</button></div>
    <div class="caras"><img src="${f.fotos.frente}" alt="Foto de frente"><canvas aria-label="Cara en 3D, arrastra para girarla"></canvas></div></div>
    <nav class="pest" role="tablist">${PESTANAS.map(p => `<button role="tab" data-p="${p}">${p}</button>`).join('')}</nav><div class="cont"></div>`;
  cara3d($('#ficha canvas'), f.P);
  $('#volver').onclick = () => { F = null; ver('inicio'); };
  $('#nombre').onchange = e => { F.nombre = e.target.value.trim() || F.nombre; guardar(); };
  $('#copiar').onclick = copiar;
  $('.pest').onclick = e => { const p = e.target.dataset.p; if (p) { pestana = p; pintar(); if (scrollY > $('.pest').offsetTop) scrollTo(0, $('.cab').offsetHeight); } };
  pintar();
}

const hecho = id => `<label>Hecho <input type="checkbox" data-hecho="${id}" ${F.hechos[id] ? 'checked' : ''}></label>`;
const op = (id, titulo, cuerpo) => `<section class="op ${F.hechos[id] ? 'hecha' : ''}"><header><h3>${titulo}</h3>${hecho(id)}</header>${cuerpo}</section>`;
const chips = (id, opciones, valor) => `<div class="chips" role="group">${opciones.map(o => `<button data-chip="${id}" data-v="${o}" aria-pressed="${o === valor}">${o}</button>`).join('')}</div>`;
const muestra = c => `<span class="muestra" style="background:${c}"></span>`;
const val = (id, detectado) => F.fijos[id] ?? detectado;

function pieza(nombre) {
  const j = J.PIEZAS[nombre], cab = F.cabezas?.[nombre];
  const texto = j.aOjo ? 'Compárala a ojo con la foto: tamaño, lóbulo y cuánto se separa' : J.describir(F.m, nombre);
  return op(nombre, nombre, `<div class="cuerpo">${F.fotos[nombre] ? `<img src="${F.fotos[nombre]}" alt="${nombre}">` : ''}<div><p class="valor">${texto[0].toUpperCase() + texto.slice(1)}</p></div></div>
    <label class="num">N.º que has elegido <input type="number" inputmode="numeric" min="1" max="999" data-num="${nombre}" value="${F.numeros[nombre] ?? ''}"></label>${cab ? `<p class="nota">En tus fotos del juego, la más parecida es la de la cabeza ${cab.n} (${cab.p} %).</p>` : ''}`);
}

const VISTAS = {
  Piel() {
    const c = F.color, t = val('tono', c.tono);
    return `<p class="nota">En el juego: Cabeza, Personalizar, pestaña Piel. El color depende de la luz de la foto, así que retócalo a ojo.</p>` +
      op('tono', 'Tono de piel', `<div class="tono" style="background:linear-gradient(90deg,${K.TONOS.map(K.hex)})"><i style="left:${t}%;background:${K.hex(K.tonoEn(t))}"></i></div>
        <div class="cuerpo">${muestra(K.hex(c.piel))}<p class="valor">Al ${t} % de la barra, contando desde la izquierda</p></div>
        <label class="num">Ajustar <input type="range" id="tono" min="0" max="100" value="${t}" style="flex:1;padding:0;border:0;background:none;accent-color:var(--luz)"></label>`) +
      op('tez', 'Tez', `<p>Elige la que tenga las mismas sombras: ojeras, arrugas y rojeces.</p>${chips('tez', ['Lisa', 'Normal', 'Con ojeras', 'Con arrugas'], val('tez'))}`) +
      op('superficie', 'Superficie dérmica', `<p>Poros y marcas de la piel.</p>${chips('superficie', ['Fina', 'Normal', 'Con poros', 'Con marcas'], val('superficie'))}`) +
      op('pecas', 'Pecas', chips('pecas', ['Ninguna', 'Pocas', 'Muchas'], val('pecas'))) +
      op('edad', 'Edad visual', '<p>Está arriba, junto a Creación. Pon la edad que aparenta y déjalo para el final: cambia toda la piel.</p>');
  },
  Cabeza: () => `<p class="nota">En el juego estos rasgos van por número. Pasa opciones hasta dar con la que encaje con la foto y la descripción, y apúntala.</p>` + Object.keys(J.PIEZAS).filter(p => J.PIEZAS[p].pestana === 'Cabeza').map(pieza).join(''),
  Cara() {
    const o = val('ojos', F.color.ojosNombre);
    return op('ojosColor', 'Color de ojos', `<div class="cuerpo">${muestra(K.hex(F.color.ojos))}<p class="valor">${o}</p></div>${chips('ojos', K.NOMBRES_OJOS.map(x => x[0]), o)}`) +
      Object.keys(J.PIEZAS).filter(p => J.PIEZAS[p].pestana === 'Cara').map(pieza).join('');
  },
  Pelo() {
    const c = F.color, col = val('pelo', c.peloNombre), lar = val('largo', c.largo), b = val('barba', c.barba), ce = val('cejasColor', c.cejasNombre);
    const zc = J.desvio(F.m, 'cejaGrosor') + (c.cejasOscuras - 22) / 12, g = val('cejas', zc > .8 ? 'Pobladas' : zc < -.8 ? 'Finas' : 'Medias');
    return `<p class="nota">El pelo y la barba son lo que más falla en una foto. Si algo no cuadra, corrígelo aquí.</p>` +
      (lar === 'Calvo' ? '' : op('peloColor', 'Color del pelo', `<div class="cuerpo">${muestra(c.pelo ? K.hex(c.pelo) : '#3a2a20')}<p class="valor">${col || 'Elige uno'}</p></div>${chips('pelo', K.NOMBRES_PELO.map(x => x[0]), col)}`)) +
      op('peinado', 'Peinado', `<div class="cuerpo"><img src="${F.fotos.frente}" alt="Peinado"><p class="valor">${lar}${lar === 'Calvo' || lar === 'Rapado' ? '' : `, ${val('volumen', c.volumen).toLowerCase()}, ${val('flequillo', c.flequillo).toLowerCase()}`}</p></div>
        ${chips('largo', ['Calvo', 'Rapado', 'Corto', 'Medio', 'Largo'], lar)}${lar === 'Calvo' ? '' : chips('volumen', ['Pegado', 'Volumen medio', 'Mucho volumen'], val('volumen', c.volumen)) + chips('flequillo', ['Frente despejada', 'Flequillo parcial', 'Con flequillo'], val('flequillo', c.flequillo)) + chips('tipo', ['Liso', 'Ondulado', 'Rizado', 'Afro', 'Trenzas'], val('tipo'))}
        <label class="num">N.º de peinado <input type="number" inputmode="numeric" min="1" max="999" data-num="Peinado" value="${F.numeros.Peinado ?? ''}"></label>`) +
      op('cejas', 'Cejas', `<p class="valor">${g}</p>${chips('cejas', ['Finas', 'Medias', 'Pobladas'], g)}`) +
      op('cejasColor', 'Ceja y color de vello facial', `<div class="cuerpo">${muestra(K.hex(c.cejas))}<p class="valor">${ce}</p></div>${chips('cejasColor', K.NOMBRES_PELO.map(x => x[0]), ce)}`) +
      op('barba', 'Vello facial', `<p class="valor">${b}</p>${chips('barba', ['Sin barba', 'Barba de pocos días', 'Bigote', 'Perilla', 'Perilla con bigote', 'Barba completa'], b)}`);
  },
  Creación() {
    const cambios = new Set(F.cambios || []);
    return `<p class="nota">Pulsa Creación en el juego y activa el modo avanzado. ${F.base ? 'Los valores parten de tu cabeza base.' : 'Aquí 50 es una cara media.'} Fíjate siempre en la palabra: dice hacia dónde mover la barra.</p>` +
      (F.fotos.perfil ? `<div class="cuerpo"><img src="${F.fotos.perfil}" alt="Foto de lado"><p>La profundidad es lo menos exacto. Gira a tu Pro y compárala con esta foto.</p></div>` : '') +
      [...new Set(J.CONTROLES.map(c => c.zona))].map(z => `<section class="zona"><h2>${z}</h2>${J.CONTROLES.filter(c => c.zona === z).map(c => {
        const v = F.valores[c.id], e = J.EJES[c.eje], d = v - 50;
        return `<div class="desl ${F.hechos[c.id] ? 'hecha' : ''} ${cambios.has(c.id) ? 'cambia' : ''}"><input type="checkbox" data-hecho="${c.id}" aria-label="Hecho" ${F.hechos[c.id] ? 'checked' : ''}>
          <div><b>${c.parte}: ${e[0].toLowerCase()}</b><small>${c.capa}. ${Math.abs(d) < 4 ? 'En el centro' : 'Hacia ' + (d < 0 ? e[1] : e[2])}</small></div>
          <input type="number" inputmode="numeric" min="0" max="100" data-val="${c.id}" aria-label="Valor" value="${v}"><div class="barra"><i style="left:${Math.min(50, v)}%;width:${Math.abs(d)}%"></i></div></div>`;
      }).join('')}</section>`).join('') +
      `<p class="nota">Orejas, párpados finos, dientes y cuello no se pueden medir con la cámara: tócalos a ojo.</p>`;
  },
  Comparar() {
    const r = F.rondas[F.rondas.length - 1];
    return `<section class="op"><h2>1. Elegir la cabeza base</h2><p>Haz fotos a la pantalla de caras predefinidas del juego, bien de frente y cerca. Busco la que más se parece y la mejor de cada rasgo.</p>
        <button class="fuerte" id="buscar">Fotos de las caras del juego</button><div id="cabezas"></div></section>
      <section class="op"><h2>2. Afinar tu Pro</h2><ol class="pasos"><li>Pon en el juego los valores de Creación.</li><li>Gira al Pro hasta que mire de frente y acércalo.</li><li>Apunta con el móvil, de frente a la pantalla. Te digo qué barras corregir.</li></ol>
        ${r ? `<div class="cuerpo"><span class="grande">${r.p} %</span><p>de parecido en la ronda ${F.rondas.length}. ${F.cambios.length ? `Hay ${F.cambios.length} barras que cambiar: están marcadas en Creación.` : 'No hace falta tocar nada más.'}</p></div>${F.cambios.length ? '<button id="iraCambios">Ver los cambios</button>' : ''}` : ''}
        <div class="acciones"><button class="fuerte" id="afinar">Apuntar con la cámara</button><button id="afinarFoto">Usar una foto o captura</button></div>
        <p class="nota">Tres o cuatro rondas suelen bastar. Desde la segunda, la app ya sabe cuánto mueve cada barra.</p></section>`;
  },
};

function pintar() {
  for (const b of document.querySelectorAll('.pest button')) b.setAttribute('aria-selected', b.dataset.p === pestana);
  const act = document.querySelector('.pest [aria-selected=true]'); act.parentNode.scrollLeft = act.offsetLeft - 60;
  const c = $('.cont'); c.innerHTML = VISTAS[pestana]();
  if (pestana === 'Comparar') {
    pintarCabezas();
    $('#buscar').onclick = () => conErrores(buscarCabezas);
    $('#afinar').onclick = () => conErrores(async () => {
      const antes = frontal; frontal = false;
      const r = await escanear(['tele']); frontal = antes; ver('ficha');
      if (r) ronda(C.medir(C.reconstruir(r.vistas)));
    });
    $('#afinarFoto').onclick = () => conErrores(async () => {
      const [a] = await elegirArchivos(); if (!a) return;
      await motor('Midiendo a tu Pro');
      const caras = await carasEn(await aLienzo(a), true); esperar('');
      if (!caras.length) throw new Error('No veo la cara de tu Pro. Acércalo en el juego y repite la foto.');
      ronda(caras.sort((x, y) => y.an - x.an)[0].m);
    });
    if ($('#iraCambios')) $('#iraCambios').onclick = () => { pestana = 'Creación'; pintar(); document.querySelector('.cambia')?.scrollIntoView({ block: 'center' }); };
  }
}
$('#ficha').addEventListener('click', e => {
  const b = e.target.closest('[data-chip]'); if (!b) return;
  F.fijos[b.dataset.chip] = b.dataset.v; guardar();
  const y = scrollY; pintar(); scrollTo(0, y);
});
$('#ficha').addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.hecho) { F.hechos[d.hecho] = t.checked; t.closest('.op,.desl').classList.toggle('hecha', t.checked); }
  else if (d.num) F.numeros[d.num] = t.value;
  else if (d.val) { F.valores[d.val] = Math.max(0, Math.min(100, Math.round(+t.value || 0))); const y = scrollY; pintar(); scrollTo(0, y); }
  else if (t.id === 'tono') { F.fijos.tono = +t.value; const y = scrollY; pintar(); scrollTo(0, y); }
  else return;
  guardar();
});

function ronda(medidas) {
  F.rondas.push({ valores: { ...F.valores }, medidas, p: J.parecido(F.m, medidas) });
  F.rondas = F.rondas.slice(-8); F.cambios = [];
  for (const c of J.CONTROLES.filter(c => c.frontal)) {
    const v = J.corregir(F.m, F.rondas, c);
    if (v !== F.valores[c.id]) { F.valores[c.id] = v; F.hechos[c.id] = false; F.cambios.push(c.id); }
  }
  guardar(); pintar();
}

/* ---------- Cabezas predefinidas ---------- */
// El detector solo ve caras grandes, así que se recorre la foto por trozos.
async function carasEn(foto, unaGrande = false) {
  const { width: W, height: H } = foto, halladas = [];
  const probar = async (x, y, s) => {
    const v = await C.detectar(recortar(foto, x, y, s, 256));
    if (!v || Math.abs(v.giro) > 28) return;
    const k = s / 256, cx = x - s / 2 + v.l[4][0] * k, cy = y - s / 2 + v.l[4][1] * k, an = anchoCara(v) * k;
    if (an < 22 || an > s * .8) return;
    if (!halladas.some(h => Math.hypot(h.x - cx, h.y - cy) < .6 * Math.max(an, h.an))) halladas.push({ x: cx, y: cy, an });
  };
  const L = Math.min(W, H);
  for (const s of unaGrande ? [L, L * .6, L * .4] : [L * .55, L * .36, L * .25, L * .17]) {
    for (let y = s / 2; y < H + s * .25; y += s / 2) {
      for (let x = s / 2; x < W + s * .25; x += s / 2) await probar(Math.min(x, W - s / 2), Math.min(y, H - s / 2), s);
      await dormir(0);
    }
    if (unaGrande && halladas.length) break;
  }
  const out = [];
  for (const h of halladas) { // segunda pasada, centrada, para medir bien
    const v = await C.detectar(recortar(foto, h.x, h.y - h.an * .1, h.an * 2.3, 512));
    if (v && Math.abs(v.giro) < 25) out.push({ ...h, m: C.medir(C.reconstruir([v])) });
  }
  return out;
}

let galeria = []; // fotos de esta sesión: no se guardan
async function buscarCabezas() {
  const archivos = await elegirArchivos(); if (!archivos.length) return;
  await motor('Buscando caras en la pantalla');
  let n = 0; galeria = [];
  for (const [i, a] of archivos.entries()) {
    esperar(`Buscando caras en la foto ${i + 1} de ${archivos.length}`);
    const foto = await aLienzo(a, 2000), caras = await carasEn(foto);
    caras.sort((p, q) => Math.abs(p.y - q.y) > p.an * .8 ? p.y - q.y : p.x - q.x);
    galeria.push({ src: foto.toDataURL('image/jpeg', .8), W: foto.width, H: foto.height, caras: caras.map(c => ({ ...c, n: ++n, p: J.parecido(F.m, c.m) })) });
  }
  esperar('');
  if (!n) throw new Error('No encuentro caras en esas fotos. Hazlas más cerca y de frente a la pantalla.');
  const todas = galeria.flatMap(g => g.caras);
  F.cabezas = {};
  for (const z of Object.keys(J.PIEZAS)) {
    const r = todas.map(c => ({ n: c.n, p: J.parecidoPieza(F.m, c.m, z) })).filter(x => x.p != null).sort((a, b) => b.p - a.p)[0];
    if (r) F.cabezas[z] = r;
  }
  guardar(); pintar();
}
function pintarCabezas() {
  if (!galeria.length) return;
  const mejores = galeria.flatMap(g => g.caras).sort((a, b) => b.p - a.p).slice(0, 3).map(c => c.n);
  $('#cabezas').innerHTML = `<p class="nota">Las más parecidas: ${mejores.map(n => `${n} (${galeria.flatMap(g => g.caras).find(c => c.n === n).p} %)`).join(', ')}. Toca la que vayas a usar y los valores de Creación partirán de ella.</p>` + galeria.map(g => `<div class="rejilla"><img src="${g.src}" alt="Caras del juego">${g.caras.map(c => {
    const s = c.an * 1.5;
    return `<button class="${mejores.includes(c.n) ? 'top' : ''}" data-base="${c.n}" aria-label="Cabeza ${c.n}, ${c.p} % de parecido" style="left:${(c.x - s / 2) / g.W * 100}%;top:${(c.y - s * .58) / g.H * 100}%;width:${s / g.W * 100}%;height:${s * 1.15 / g.H * 100}%"><span>${c.n}</span></button>`;
  }).join('')}</div>`).join('');
  $('#cabezas').onclick = e => {
    const b = e.target.closest('[data-base]'); if (!b) return;
    F.base = galeria.flatMap(g => g.caras).find(c => c.n == b.dataset.base).m;
    for (const c of J.CONTROLES) F.valores[c.id] = J.inicial(F.m, c, F.base);
    F.rondas = []; F.cambios = []; F.hechos = {}; guardar(); pintar();
    avisar(`Cabeza ${b.dataset.base} elegida como base. Los valores de Creación ya parten de ella.`);
  };
}

/* ---------- Copiar ---------- */
async function copiar() {
  const c = F.color, l = [`${F.nombre} en FC 27`, '', 'PIEL', `Tono de piel: ${val('tono', c.tono)} % de la barra`];
  for (const k of ['tez', 'superficie', 'pecas']) if (F.fijos[k]) l.push(`${{ tez: 'Tez', superficie: 'Superficie dérmica', pecas: 'Pecas' }[k]}: ${F.fijos[k]}`);
  const piezas = p => Object.keys(J.PIEZAS).filter(k => J.PIEZAS[k].pestana === p && !J.PIEZAS[k].aOjo).forEach(k => l.push(`${k}${F.numeros[k] ? ' ' + F.numeros[k] : ''}: ${J.describir(F.m, k)}`));
  l.push('', 'CABEZA'); piezas('Cabeza');
  l.push('', 'CARA', `Color de ojos: ${val('ojos', c.ojosNombre)}`); piezas('Cara');
  l.push('', 'PELO', `Peinado: ${(val('largo', c.largo) === 'Calvo' ? ['Calvo'] : [val('largo', c.largo), val('tipo'), val('volumen', c.volumen), val('flequillo', c.flequillo)]).filter(Boolean).join(', ')}${F.numeros.Peinado ? ` (n.º ${F.numeros.Peinado})` : ''}`,
    `Color: ${val('pelo', c.peloNombre) || 'sin pelo'}`, `Cejas y vello facial: ${val('cejasColor', c.cejasNombre)}`, `Barba: ${val('barba', c.barba)}`, '', 'CREACIÓN (0 a 100)');
  for (const k of J.CONTROLES) { const v = F.valores[k.id], e = J.EJES[k.eje]; l.push(`${k.zona} > ${k.capa} > ${k.parte}, ${e[0].toLowerCase()}: ${v}${Math.abs(v - 50) < 4 ? '' : ` (${v < 50 ? e[1] : e[2]})`}`); }
  const t = l.join('\n');
  try { await navigator.clipboard.writeText(t); avisar('Copiado. Pégalo donde quieras.'); }
  catch { avisar('El navegador no deja copiar.'); }
}

/* ---------- Arranque ---------- */
J.cargarReferencia().then(() => ver('inicio')).catch(() => avisar('Falta un archivo de la app. Recarga la página.'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
