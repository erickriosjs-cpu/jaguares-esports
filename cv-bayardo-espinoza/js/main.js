// Visor de documentos
const visor = document.getElementById('visor');
const visorImg = visor.querySelector('img');
document.querySelectorAll('.galeria button, .proy-img button').forEach(b => {
  b.addEventListener('click', () => {
    const img = b.querySelector('img');
    visorImg.src = b.dataset.full;
    visorImg.alt = img.alt;
    visor.showModal();
  });
});
visor.querySelector('.cerrar').addEventListener('click', () => visor.close());
visor.addEventListener('click', e => { if (e.target === visor) visor.close(); });

// Año actual
document.getElementById('anio').textContent = new Date().getFullYear();

// Animación al hacer scroll
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
}, { threshold: .12 }) : null;
document.querySelectorAll('.linea > li, .tarjeta, .herr li, .galeria figure, .proy, .datos li').forEach(el => {
  if (io) { el.classList.add('revelar'); io.observe(el); }
});
window.addEventListener('beforeprint', () => document.querySelectorAll('.revelar').forEach(el => el.classList.add('visto')));

// Sección activa en el menú
const enlaces = [...document.querySelectorAll('.nav nav a')];
const secciones = enlaces.map(a => document.querySelector(a.getAttribute('href')));
if ('IntersectionObserver' in window) {
  const io2 = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) enlaces.forEach(a => a.classList.toggle('activo', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secciones.forEach(s => s && io2.observe(s));
}
