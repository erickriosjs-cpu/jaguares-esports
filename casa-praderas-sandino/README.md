# Casa 2G-6 · Praderas de Sandino

Página estática (HTML/CSS/JS sin dependencias) de la casa esquinera en venta, publicada en Cloudflare Pages.

- Textos: tomados de la oferta en PDF (Canva). Fotos: 64 fotos de la carpeta de Drive (img/fotos/NN-640.webp y NN-1600.webp, NN = número del archivo original).
- Fotos del residencial (garita, parque, calles): recortes de la página 6 del PDF.
- Contacto: editar `CONTACTO` al inicio de js/main.js (whatsapp, telefono, correo). Sin datos, el formulario solo copia el mensaje.
- Publicación: push a la rama claude/project-thread-8yzfib del repo jaguares-esports (workflow publicar-casa-praderas.yml).
- Versión en inglés: /en/ se genera desde index.html con `python3 casa-praderas-sandino-fuente/en.py casa-praderas-sandino/index.html casa-praderas-sandino/en/index.html` (diccionario de textos en en.py). Los textos del JS cambian según `<html lang>`.
- Rótulo imprimible: /rotulo/ (ES) y /en/sign/ (EN); PDF en docs/rotulo-se-vende.pdf y docs/for-sale-sign.pdf. QR en img/qr.* e img/qr-en.*.
