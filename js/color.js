// Colores y pelo: piel, iris, cejas, peinado y barba a partir de la foto de frente.
import { segmentar } from './cara.js';

export function lab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92);
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * R + .3576 * G + .1805 * B) / .9505), y = f(.2126 * R + .7152 * G + .0722 * B),
    z = f((.0193 * R + .1192 * G + .9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mediana = a => a.sort((x, y) => x - y)[a.length >> 1];
const colorMedio = px => px.length ? [0, 1, 2].map(k => mediana(px.map(p => p[k]))) : null;

// Tonos leídos de la barra «Tono de piel» de FC 27, de izquierda a derecha
export const TONOS = [[190, 147, 134], [187, 144, 128], [185, 142, 124], [184, 140, 121], [184, 139, 119], [183, 138, 117], [182, 134, 113], [179, 128, 107], [165, 114, 93], [147, 99, 76], [131, 84, 61], [119, 77, 55], [111, 71, 48], [92, 59, 38], [79, 46, 25], [72, 46, 23], [71, 43, 23], [69, 40, 24], [63, 37, 30]];

// Luminosidad de la piel en foto -> posición en la barra (%). La cara iluminada se ve
// más clara que la muestra de la barra; medido en capturas del propio juego.
const CURVA = [[84, 5], [65, 23], [58, 42], [47, 60], [33, 100]];
export function posicionTono(rgb) {
  const L = lab(rgb)[0];
  if (L >= CURVA[0][0]) return CURVA[0][1];
  for (let i = 1; i < CURVA.length; i++) {
    const [a, pa] = CURVA[i - 1], [b, pb] = CURVA[i];
    if (L >= b) return Math.round(pa + (a - L) / (a - b) * (pb - pa));
  }
  return 100;
}
export const tonoEn = p => TONOS[Math.round(p / 100 * (TONOS.length - 1))];

const OJOS = [['Marrón muy oscuro', '#2a1a12'], ['Marrón', '#4d2f1c'], ['Avellana', '#6b5230'], ['Verde', '#5f6f4c'],
  ['Azul', '#5a7f9f'], ['Gris', '#7d868c']];
const PELOS = [['Negro', '#17130f'], ['Castaño oscuro', '#2f2018'], ['Castaño', '#553a26'], ['Rubio oscuro', '#80603f'],
  ['Rubio', '#b8935c'], ['Rojo', '#6e3a1c'], ['Canoso', '#7c7a78'], ['Blanco', '#c9c6c2']];
export const NOMBRES_OJOS = OJOS, NOMBRES_PELO = PELOS;

function nombreIris(rgb) {
  const [L, a, b] = lab(rgb);
  if (L < 20) return OJOS[0][0];
  if (b < -3) return 'Azul';
  if (b < 4 && a < 4) return L < 28 ? OJOS[0][0] : 'Gris';
  if (a < 1.5) return 'Verde';
  if (L > 34 && a < 9) return 'Avellana';
  return L < 27 ? OJOS[0][0] : 'Marrón';
}
function nombrePelo(rgb) {
  const [L, a, b] = lab(rgb), c = Math.hypot(a, b);
  if (L < 10) return 'Negro';
  if (c < 6) return L > 68 ? 'Blanco' : L > 36 ? 'Canoso' : L < 17 ? 'Negro' : 'Castaño oscuro';
  if (a > 10.5 && a > b * .65 && L > 15) return 'Rojo';
  return L < 24 ? 'Castaño oscuro' : L < 38 ? 'Castaño' : L < 52 ? 'Rubio oscuro' : 'Rubio';
}

export function analizarColor(foto, v) {
  const ctx = foto.getContext('2d', { willReadFrequently: true });
  const { l } = v, W = foto.width, H = foto.height;
  const D = ctx.getImageData(0, 0, W, H).data;
  const px = (x, y) => { const i = ((y | 0) * W + (x | 0)) * 4; return [D[i], D[i + 1], D[i + 2]]; };
  const dentro = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const cara = Math.hypot(l[454][0] - l[234][0], l[454][1] - l[234][1]);
  const zona = (ids, r = .03) => {
    const out = [], R = Math.max(2, cara * r), paso = Math.max(1, R / 5);
    for (const i of ids) for (let y = -R; y <= R; y += paso) for (let x = -R; x <= R; x += paso)
      if (dentro(l[i][0] + x, l[i][1] + y)) out.push(px(l[i][0] + x, l[i][1] + y));
    return out;
  };

  // Piel: mejillas y frente
  const piel = colorMedio(zona([50, 280, 205, 425, 151, 118, 347])), Lpiel = lab(piel)[0];

  // Iris: corona entre la pupila y el borde, solo entre los párpados y sin brillos
  const iris = [];
  for (const [c, bordes, sup, inf] of [[468, [469, 471], 159, 145], [473, [474, 476], 386, 374]]) {
    if (!l[c]) continue;
    const r = Math.hypot(l[bordes[0]][0] - l[bordes[1]][0], l[bordes[0]][1] - l[bordes[1]][1]) / 2;
    for (let y = -r; y <= r; y += Math.max(.5, r / 14)) for (let x = -r; x <= r; x += Math.max(.5, r / 14)) {
      const d = Math.hypot(x, y) / r, Y = l[c][1] + y;
      if (d > .5 && d < .85 && Y > l[sup][1] + r * .25 && Y < l[inf][1] - r * .12 && dentro(l[c][0] + x, Y)) iris.push(px(l[c][0] + x, Y));
    }
  }
  iris.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const ojos = colorMedio(iris.slice(iris.length * .15 | 0, Math.ceil(iris.length * .8))) || [70, 50, 35];

  // Recorte cuadrado alrededor de la cabeza para separar el pelo
  const lado = cara * 2.7, ox = (l[454][0] + l[234][0]) / 2 - lado / 2, oy = l[9][1] - lado * .42;
  const rec = document.createElement('canvas'); rec.width = rec.height = 512;
  rec.getContext('2d').drawImage(foto, ox, oy, lado, lado, 0, 0, 512, 512);
  const m = segmentar(rec), e = m.w / lado;
  const clase = (x, y) => {
    const a = (x - ox) * e | 0, b = (y - oy) * e | 0;
    return a < 0 || b < 0 || a >= m.w || b >= m.h ? 0 : m.d[b * m.w + a];
  };
  const altoCara = l[152][1] - l[10][1], pelos = [];
  let techo = Infinity, suelo = 0, bajos = 0, area = 0;
  for (let j = 0; j < m.h; j += 2) for (let i = 0; i < m.w; i += 2) {
    if (m.d[j * m.w + i] !== 1) continue;
    const x = ox + i / e, y = oy + j / e;
    const t = (y - l[10][1]) / altoCara;
    // la barba también se marca como pelo: fuera del óvalo inferior de la cara
    if (t > .3 && x > l[58][0] && x < l[288][0]) continue;
    area++; techo = Math.min(techo, y); suelo = Math.max(suelo, y);
    if (t > .95) bajos++;
    if (dentro(x, y)) pelos.push(px(x, y));
  }
  const areaCara = (cara * e / 2) * (altoCara * e / 2);
  const cubre = area / areaCara, volumen = (l[10][1] - techo) / altoCara;
  pelos.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const pelo = colorMedio(pelos.slice(pelos.length * .25 | 0, Math.ceil(pelos.length * .85)));
  const flequillo = [10, 109, 338, 151, 108, 337].filter(i => clase(...l[i]) === 1).length;
  const largo = cubre < .05 ? 'Calvo' : volumen < .13 && cubre < .22 ? 'Rapado'
    : bajos > area * .12 ? 'Largo' : (suelo - l[10][1]) / altoCara > .85 ? 'Medio' : 'Corto';

  // Barba: cuánto más oscura es cada zona que la mejilla
  const oscuro = ids => Lpiel - lab(colorMedio(zona(ids, .022)))[0];
  const bigote = oscuro([92, 322, 165, 391]), menton = oscuro([199, 208, 428, 200]),
    mandibula = oscuro([192, 416, 135, 364, 214, 434]);
  const hay = v => v > 9, sombra = v => v > 6;
  const barba = hay(mandibula) && (hay(menton) || bigote > 14) ? 'Barba completa' : hay(menton) && hay(bigote) ? 'Perilla con bigote'
    : hay(menton) ? 'Perilla' : hay(bigote) ? 'Bigote' : sombra(menton) && sombra(bigote) ? 'Barba de pocos días' : 'Sin barba';
  // en las cejas siempre se cuela piel: cuenta solo la mitad más oscura
  const pc = zona([105, 334, 52, 282, 66, 296, 53, 283], .014).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const cejas = colorMedio(pc.slice(pc.length * .05 | 0, Math.ceil(pc.length * .45)));

  return {
    piel, tono: posicionTono(piel), ojos, ojosNombre: nombreIris(ojos),
    pelo: largo === 'Calvo' ? null : pelo, peloNombre: pelo && largo !== 'Calvo' ? nombrePelo(pelo) : '',
    largo, volumen: volumen > .42 ? 'Mucho volumen' : volumen > .24 ? 'Volumen medio' : 'Pegado',
    flequillo: flequillo >= 4 ? 'Con flequillo' : flequillo >= 2 ? 'Flequillo parcial' : 'Frente despejada',
    barba, cejas,
    // la piel tiñe las cejas de rojizo: se parte del color del pelo, salvo canas
    cejasNombre: pelo && largo !== 'Calvo' && !/Canoso|Blanco/.test(nombrePelo(pelo)) ? nombrePelo(pelo) : nombrePelo(cejas), cejasOscuras: Lpiel - lab(cejas)[0],
    datos: { cubre, volumen, bajos: bajos / (area || 1), bigote, menton, mandibula, flequillo },
  };
}
