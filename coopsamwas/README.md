# Sitio web COOPSAMWAS, R.L.

Sitio estático (HTML, CSS y JS, sin dependencias) para Cloudflare Pages.

- Páginas: Inicio, Quiénes somos, Servicios, Proyectos, Fauna y territorio, Contacto.
- Los textos salen del dossier institucional (dic. 2026). Las páginas se generan con
  `coopsamwas-fuente/generar.py` (en el repositorio): `python3 generar.py <carpeta>`.
- El formulario de cotización no guarda datos: arma el mensaje y lo abre en WhatsApp o en el correo.
- Mientras la cooperativa no autorice nombrar a su cliente, el sitio dice "la empresa minera contratante"
  (variable CLIENTE en generar.py).
- Al cambiar CSS o JS, subir V en generar.py y volver a generar.
