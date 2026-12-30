<p align="center"><img src="icono-192.png" width="120" alt="Cara a FC 27"></p>

# Cara a FC 27

Escanea una cara con el móvil y te dice qué poner en el editor de FC 27, en Clubes y en Modo Carrera.

## 👉 [Abrir la web: kralosmtr.github.io/cara-fc27](https://kralosmtr.github.io/cara-fc27/)

Funciona en el móvil y en el ordenador, sin instalar nada. Las fotos no salen de tu dispositivo.

1. **Escanea** la cara con la cámara, o usa fotos.
2. **Copia** los rasgos en el juego: piel, cabeza, cara, pelo y las 40 barras de Creación.
3. **Compara** apuntando a tu Pro en la tele, y corrige lo que te marque.

## Cómo funciona
- `js/cara.js`: detecta 468 puntos (MediaPipe, dentro del móvil), endereza la cara y toma las medidas.
- `js/color.js`: piel, ojos, pelo y barba.
- `js/juego.js`: pasa las medidas a los controles del juego. 50 = cara media, 20 puntos por desviación típica.
- `js/referencia.json`: media y variación de cada medida, de 515 retratos oficiales de dominio público.
- `js/app.js`: pantallas.

## De dónde salen los nombres del juego
- Piel, Cabeza, Cara y Pelo: capturas de FC 27 en español (fctoolshub.com).
- Creación: traducción de los menús de FC 26 documentados en github.com/JoaV2606/facelab-fc26. En FC 27 algún nombre puede cambiar.

## Límites
- EA no publica qué hace cada punto de las barras: los valores son un punto de partida y se afinan en «Comparar».
- La profundidad (perfil) es aproximada. Las orejas no se miden.
- El motor de Google intenta enviar estadísticas de uso; la política de seguridad de `index.html` lo bloquea.

`vendor/` contiene MediaPipe Tasks Vision (Apache 2.0, ver `vendor/LICENSE`).

## Para desarrollar
- Servidor de pruebas en el PC: `python -m http.server 4380 --bind 127.0.0.1` en esta carpeta.
- Cada cambio en `main` vuelve a publicar la web.
