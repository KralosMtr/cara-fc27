// Traduce las medidas de una cara a las opciones del editor de FC 27.
// Pestañas y nombres de Piel / Cabeza / Cara / Pelo: capturas del juego en español.
// Controles de Creación: traducción de los menús en inglés documentados para FC 26.

export const EJES = {
  ancho: ['Anchura', 'estrechar', 'ensanchar'],
  alto: ['Altura', 'bajar', 'subir'],
  fondo: ['Profundidad', 'atrás', 'adelante'],
  forma: ['Forma', 'redonda', 'angular'],
  tam: ['Tamaño', 'más grande', 'más pequeño'],
  vol: ['Volumen', 'menos', 'más'],
};
const E = 'Esqueleto', T = 'Tejido blando', G = 'Grasa';

// [zona, capa, parte, eje, medida, frontal]  frontal = se puede comparar con una foto de frente
export const CONTROLES = [
  ['Cabeza', E, 'Cráneo', 'ancho', 'craneoAncho', 1],
  ['Cabeza', E, 'Cráneo', 'alto', 'craneoAlto', 1],
  ['Cabeza', E, 'Sienes', 'ancho', 'sienes', 1],
  ['Frente', E, 'Parte superior de la frente', 'ancho', 'frenteAncho', 1],
  ['Frente', E, 'Parte superior de la frente', 'fondo', 'frenteFondo', 0],
  ['Frente', E, 'Parte inferior de la frente', 'fondo', 'frenteBaja', 0],
  ['Cejas', E, 'Cejas', 'alto', 'cejaAlto', 1],
  ['Cejas', E, 'Cejas', 'ancho', 'cejaSep', 1],
  ['Cejas', E, 'Cejas', 'fondo', 'cejaFondo', 0],
  ['Cejas', E, 'Extremos superiores externos', 'alto', 'cejaInclina', 1],
  ['Ojos', E, 'Ojos', 'ancho', 'ojoSep', 1],
  ['Ojos', E, 'Ojos', 'alto', 'ojoAlto', 1],
  ['Ojos', E, 'Ojos', 'fondo', 'ojoFondo', 0],
  ['Ojos', E, 'Ojos', 'tam', 'ojoTam', 1],
  ['Ojos', T, 'Centro del párpado superior', 'alto', 'ojoAbre', 1],
  ['Ojos', T, 'Comisura externa del ojo', 'alto', 'ojoInclina', 1],
  ['Nariz', E, 'Nariz', 'ancho', 'narizAncho', 1],
  ['Nariz', E, 'Nariz', 'alto', 'narizAlto', 1],
  ['Nariz', E, 'Nariz', 'fondo', 'narizFondo', 0],
  ['Nariz', E, 'Laterales del puente nasal', 'ancho', 'puenteAncho', 1],
  ['Nariz', E, 'Centro del puente nasal', 'fondo', 'puenteFondo', 0],
  ['Nariz', E, 'Parte superior del puente nasal', 'fondo', 'puenteAltoFondo', 0],
  ['Nariz', T, 'Parte inferior de la punta nasal', 'alto', 'puntaAlto', 1],
  ['Nariz', T, 'Extremo externo de la fosa nasal', 'alto', 'aletaAlto', 1],
  ['Mejillas', E, 'Mejillas', 'ancho', 'pomuloAncho', 1],
  ['Mejillas', E, 'Mejillas', 'fondo', 'pomuloFondo', 0],
  ['Mejillas', G, 'Mejillas inferiores', 'vol', 'mejilla', 1],
  ['Boca', E, 'Boca', 'ancho', 'bocaAncho', 1],
  ['Boca', E, 'Boca', 'alto', 'bocaAlto', 1],
  ['Boca', E, 'Boca', 'fondo', 'bocaFondo', 0],
  ['Boca', T, 'Comisuras de la boca', 'alto', 'comisuras', 1],
  ['Boca', G, 'Labio superior', 'vol', 'labioSup', 1],
  ['Boca', G, 'Labio inferior', 'vol', 'labioInf', 1],
  ['Mentón', E, 'Mentón', 'ancho', 'mentonAncho', 1],
  ['Mentón', E, 'Mentón', 'alto', 'mentonAlto', 1],
  ['Mentón', E, 'Mentón', 'fondo', 'mentonFondo', 0],
  ['Mandíbula', E, 'Mandíbula', 'ancho', 'mandibulaAncho', 1],
  ['Mandíbula', E, 'Mandíbula', 'alto', 'mandibulaAlto', 1],
  ['Mandíbula', E, 'Mandíbula', 'forma', 'mandibulaForma', 1],
  ['Mandíbula', E, 'Parte interna inferior', 'ancho', 'mandibulaBaja', 1],
].map(([zona, capa, parte, eje, medida, frontal]) => ({
  id: medida, zona, capa, parte, eje, medida, frontal: !!frontal,
  // en el juego, «Tamaño» va al revés; un mentón más largo se consigue bajándolo
  signo: eje === 'tam' || medida === 'mentonAlto' ? -1 : 1,
}));

// Rasgos con número (Ojos 12, Nariz 43...). Cada adjetivo: [medida, si es bajo, si es alto]
export const PIEZAS = {
  Frente: { pestana: 'Cabeza', rasgos: [['craneoAlto', 'baja', 'alta'], ['frenteAncho', 'estrecha', 'ancha'], ['frenteFondo', 'echada hacia atrás', 'abombada']] },
  Mandíbula: { pestana: 'Cabeza', rasgos: [['mandibulaAncho', 'estrecha', 'ancha'], ['mandibulaForma', 'redondeada', 'marcada'], ['mandibulaAlto', 'con el ángulo bajo', 'con el ángulo alto']] },
  Orejas: { pestana: 'Cabeza', aOjo: true, rasgos: [] },
  Mejillas: { pestana: 'Cabeza', rasgos: [['pomuloAncho', 'pómulos estrechos', 'pómulos anchos'], ['pomuloFondo', 'pómulos planos', 'pómulos salientes'], ['mejilla', 'mejillas hundidas', 'mejillas llenas']] },
  Mentón: { pestana: 'Cabeza', rasgos: [['mentonAncho', 'afilado', 'ancho'], ['mentonAlto', 'corto', 'largo'], ['mentonFondo', 'retraído', 'saliente']] },
  Ojos: { pestana: 'Cara', rasgos: [['ojoTam', 'pequeños', 'grandes'], ['ojoAbre', 'entrecerrados', 'muy abiertos'], ['ojoSep', 'juntos', 'separados'], ['ojoInclina', 'caídos por fuera', 'rasgados hacia arriba']] },
  'Arco superciliar': { pestana: 'Cara', rasgos: [['cejaAlto', 'bajo, pegado al ojo', 'alto'], ['cejaFondo', 'plano', 'saliente'], ['cejaInclina', 'caído por fuera', 'elevado por fuera']] },
  Nariz: { pestana: 'Cara', rasgos: [['narizAncho', 'estrecha', 'ancha'], ['narizAlto', 'larga', 'corta'], ['narizFondo', 'chata', 'prominente'], ['puntaAlto', 'punta caída', 'punta respingona']] },
  Boca: { pestana: 'Cara', rasgos: [['bocaAncho', 'estrecha', 'ancha'], ['labioSup', 'labio superior fino', 'labio superior grueso'], ['labioInf', 'labio inferior fino', 'labio inferior grueso'], ['comisuras', 'comisuras caídas', 'comisuras hacia arriba']] },
};

let ref;
export const cargarReferencia = async () => ref ??= await (await fetch('js/referencia.json')).json();
export const caraMedia = () => ref.cara;

export const desvio = (m, k) => (m[k] - ref.m[k][0]) / ref.m[k][1];
const limitar = v => Math.max(0, Math.min(100, v));
const PASO = 20; // puntos de la barra por cada desviación típica

// Primer valor: 50 es la cara media o, si se ha elegido una cabeza del juego, esa cabeza
export const inicial = (m, c, base) =>
  Math.round(limitar(50 + c.signo * PASO * (desvio(m, c.medida) - (base && c.frontal ? desvio(base, c.medida) : 0))));

export function describir(m, pieza) {
  const r = PIEZAS[pieza].rasgos.map(([k, bajo, alto]) => {
    const z = desvio(m, k), a = Math.abs(z);
    return a < .6 ? null : { a, t: (z < 0 ? bajo : alto) + (a > 1.6 ? ' (mucho)' : '') };
  }).filter(Boolean).sort((a, b) => b.a - a.a);
  return r.length ? r.map(x => x.t).join(', ') : 'de tamaño y forma medios';
}

// Parecido entre dos caras de frente (0-100) y por pieza
const FRONTALES = CONTROLES.filter(c => c.frontal).map(c => c.medida);
export function parecido(a, b, claves = FRONTALES) {
  const e = claves.reduce((s, k) => s + Math.min(3, Math.abs(desvio(a, k) - desvio(b, k))) ** 2, 0) / claves.length;
  return Math.round(100 * Math.exp(-e / 3));
}
export const parecidoPieza = (a, b, pieza) => {
  const claves = PIEZAS[pieza].rasgos.map(r => r[0]).filter(k => FRONTALES.includes(k));
  return claves.length ? parecido(a, b, claves) : null;
};

// Afinar con la tele. rondas = [{ valores, medidas }]: lo que había puesto y lo que se midió.
// Con dos rondas ya se sabe cuánto mueve la cara cada punto de esa barra.
export function corregir(objetivo, rondas, c) {
  const u = rondas[rondas.length - 1], v = u.valores[c.id];
  const falta = c.signo * (desvio(objetivo, c.medida) - desvio(u.medidas, c.medida));
  if (Math.abs(falta) < .3) return v;
  let porPunto = 1 / PASO;
  for (let i = rondas.length - 2; i >= 0; i--) {
    const dv = v - rondas[i].valores[c.id];
    if (Math.abs(dv) < 5) continue;
    const dm = c.signo * (desvio(u.medidas, c.medida) - desvio(rondas[i].medidas, c.medida));
    porPunto = Math.max(.02, Math.min(.15, dm / dv));
    break;
  }
  return Math.round(limitar(v + Math.max(-30, Math.min(30, .8 * falta / porPunto))));
}
