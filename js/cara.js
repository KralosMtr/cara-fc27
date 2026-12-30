// Motor facial: detecta 478 puntos con MediaPipe (en el propio móvil), une varias
// tomas en una cara 3D y saca de ella las medidas que usa el editor del juego.
import { FaceLandmarker, ImageSegmenter } from '../vendor/vision_bundle.mjs';

const RAIZ = new URL('..', import.meta.url).href;
const N = 468;
let archivos, malla, modoMalla, segmentador;

// Los archivos grandes van en trozos (nombre.0, nombre.1...) para poder subirlos a GitHub desde el navegador
async function unir(ruta, trozos) {
  return new Blob(await Promise.all(Array.from({ length: trozos }, async (_, i) => {
    const r = await fetch(`${RAIZ}vendor/${ruta}.${i}`);
    if (!r.ok) throw new Error(`Falta ${ruta}.${i}`);
    return r.arrayBuffer();
  })), { type: ruta.endsWith('.wasm') ? 'application/wasm' : '' });
}
const prepararArchivos = async () => archivos ??= {
  wasmLoaderPath: RAIZ + 'vendor/wasm/vision_wasm_internal.js',
  wasmBinaryPath: URL.createObjectURL(await unir('wasm/vision_wasm_internal.wasm', 2)),
};

export const TRIANGULOS = FaceLandmarker.FACE_LANDMARKS_TESSELATION;
export const CONTORNOS = FaceLandmarker.FACE_LANDMARKS_CONTOURS;

export async function cargarMalla() {
  if (malla) return;
  await prepararArchivos();
  const crear = delegate => FaceLandmarker.createFromOptions(archivos, {
    baseOptions: { modelAssetPath: RAIZ + 'vendor/face_landmarker.task', delegate },
    runningMode: 'IMAGE', numFaces: 1,
    outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
  });
  try { malla = await crear('GPU'); } catch { malla = await crear('CPU'); }
  modoMalla = 'IMAGE';
}

export async function cargarSegmentador() {
  await prepararArchivos();
  if (segmentador) return;
  const modelo = new Uint8Array(await (await unir('selfie_multiclass.tflite', 3)).arrayBuffer());
  segmentador = await ImageSegmenter.createFromOptions(archivos, {
    baseOptions: { modelAssetBuffer: modelo, delegate: 'CPU' },
    runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false,
  });
}

// Clases: 0 fondo, 1 pelo, 2 piel del cuerpo, 3 piel de la cara, 4 ropa, 5 accesorios
export function segmentar(lienzo) {
  const r = segmentador.segment(lienzo), m = r.categoryMask;
  const datos = { w: m.width, h: m.height, d: m.getAsUint8Array().slice() };
  r.close();
  return datos;
}

// lente: 'movil' corrige la perspectiva de una cámara de móvil cercana (nariz inflada).
export async function detectar(fuente, { video = false, lente = null } = {}) {
  const modo = video ? 'VIDEO' : 'IMAGE';
  if (modoMalla !== modo) { await malla.setOptions({ runningMode: modo }); modoMalla = modo; }
  const r = video ? malla.detectForVideo(fuente, performance.now()) : malla.detect(fuente);
  if (!r.faceLandmarks.length || !r.facialTransformationMatrixes.length) return null;
  const W = fuente.videoWidth || fuente.width, H = fuente.videoHeight || fuente.height;
  const l = r.faceLandmarks[0], m = r.facialTransformationMatrixes[0].data;
  const R = [0, 1, 2].map(c => {
    const v = [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]], n = Math.hypot(...v);
    return v.map(x => x / n);
  }); // R[c] = eje c de la cara visto desde la cámara
  const gestos = Object.fromEntries((r.faceBlendshapes[0]?.categories || []).map(c => [c.categoryName, c.score]));

  // 1.6 sale de simular caras conocidas a 35-55 cm: es lo que mejor las recupera
  const f = 1.6 * Math.max(W, H), p = new Float32Array(N * 3);
  let zm = 0;
  for (let i = 0; i < N; i++) zm += l[i].z / N;
  for (let i = 0; i < N; i++) {
    const z = -(l[i].z - zm) * W, k = lente === 'movil' ? 1 - z / f : 1;
    p[i * 3] = (l[i].x - .5) * W * k;
    p[i * 3 + 1] = -(l[i].y - .5) * H * k;
    p[i * 3 + 2] = z;
  }
  const g = 180 / Math.PI;
  return {
    p, R, W, H, gestos,
    l: l.map(q => [q.x * W, q.y * H]),
    giro: Math.atan2(R[2][0], R[2][2]) * g,       // + = gira hacia su izquierda
    cabeceo: Math.asin(Math.max(-1, Math.min(1, R[2][1]))) * g, // + = mira arriba
    ladeo: Math.atan2(R[0][1], R[0][0]) * g,
  };
}

const punto = (R, v) => R.map(e => e[0] * v[0] + e[1] * v[1] + e[2] * v[2]);

function normalizar(P) {
  const x = (P[454][0] + P[234][0]) / 2, y = (P[33][1] + P[263][1]) / 2, z = (P[33][2] + P[263][2]) / 2;
  const s = Math.sqrt(Math.abs(P[454][0] - P[234][0]) * Math.abs(P[10][1] - P[152][1]));
  return P.map(q => [(q[0] - x) / s, (q[1] - y) / s, (q[2] - z) / s]);
}

// Une todas las vistas ya enderezadas; las de frente mandan. Se probó a triangular la
// profundidad con las de lado y empeoraba: los puntos se desplazan varios milímetros al girar.
export function reconstruir(vistas) {
  const peso = vistas.map(v => Math.exp(-((v.giro / 18) ** 2)) + .01), total = peso.reduce((a, b) => a + b);
  const caras = vistas.map(v =>
    normalizar(Array.from({ length: N }, (_, i) => punto(v.R, [v.p[i * 3], v.p[i * 3 + 1], v.p[i * 3 + 2]]))));
  return normalizar(caras[0].map((_, i) => [0, 1, 2].map(k => caras.reduce((a, c, j) => a + c[i][k] * peso[j], 0) / total)));
}

// Medidas sobre la cara normalizada (x a la derecha de la foto, y arriba, z hacia la cámara)
export function medir(P) {
  const X = i => P[i][0], Y = i => P[i][1], Z = i => P[i][2];
  const an = (a, b) => Math.abs(X(a) - X(b));
  const y = (...i) => i.reduce((s, k) => s + Y(k), 0) / i.length;
  const z = (...i) => i.reduce((s, k) => s + Z(k), 0) / i.length;
  const d = (a, b) => Math.hypot(X(a) - X(b), Y(a) - Y(b), Z(a) - Z(b));
  const ojo = y(33, 133, 263, 362), centro = (X(33) + X(133) + X(263) + X(362)) / 4;
  const largoOjo = (d(33, 133) + d(263, 362)) / 2;
  const angulo = (a, v, b) => {
    const u = [X(a) - X(v), Y(a) - Y(v)], w = [X(b) - X(v), Y(b) - Y(v)];
    return Math.acos((u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w));
  };
  return {
    craneoAncho: an(127, 356), craneoAlto: Y(10) - ojo, sienes: an(21, 251),
    frenteAncho: an(103, 332), frenteFondo: Z(10) - Z(9), frenteBaja: Z(9) - z(133, 362),
    cejaAlto: y(105, 334, 52, 282) - ojo, cejaSep: an(107, 336), cejaFondo: z(105, 334) - z(159, 386),
    cejaInclina: y(70, 300) - y(107, 336), cejaGrosor: y(105, 334) - y(52, 282),
    ojoSep: an(133, 362), ojoAlto: ojo - Y(152), ojoFondo: z(133, 362) - Z(168), ojoTam: largoOjo,
    ojoAbre: (d(159, 145) + d(386, 374)) / 2 / largoOjo, ojoInclina: y(33, 263) - y(133, 362),
    narizAncho: an(129, 358), narizAlto: Y(2) - ojo, narizFondo: Z(1) - z(129, 358),
    narizLado: (X(1) + X(4)) / 2 - centro, puenteAncho: an(198, 420), puenteFondo: Z(195) - z(133, 362),
    puenteAltoFondo: Z(168) - z(133, 362), puntaAlto: Y(1) - Y(2), aletaAlto: y(129, 358) - Y(2),
    pomuloAncho: an(116, 345), pomuloFondo: z(50, 280) - z(33, 263), mejilla: an(132, 361) / an(116, 345),
    mandibulaAncho: an(172, 397), mandibulaAlto: y(172, 397) - Y(152),
    mandibulaForma: -(angulo(132, 172, 150) + angulo(361, 397, 379)) / 2, mandibulaBaja: an(150, 379),
    mentonAncho: an(149, 378), mentonAlto: Y(17) - Y(152), mentonFondo: Z(199) - Z(17), mentonLado: X(152) - centro,
    bocaAncho: an(61, 291), bocaAlto: Y(13) - ojo, bocaFondo: Z(13) - Z(2), comisuras: y(61, 291) - Y(13),
    labioSup: Y(0) - Y(13), labioInf: Y(14) - Y(17),
    alargada: Math.abs(Y(10) - Y(152)) / an(234, 454),
  };
}
