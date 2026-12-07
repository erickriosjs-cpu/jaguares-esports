// COOPSAMWAS, R.L. — menú móvil, visor de fotos y formulario de cotización
(function () {
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
  }

  // Visor de fotos de proyectos
  var visor = document.querySelector('.visor');
  if (visor && visor.showModal) {
    document.querySelectorAll('[data-ampliar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var im = visor.querySelector('img');
        im.src = b.dataset.ampliar;
        im.alt = b.dataset.titulo;
        visor.querySelector('.visor__titulo').textContent = b.dataset.titulo;
        visor.showModal();
      });
    });
    visor.addEventListener('click', function (ev) { if (ev.target === visor) visor.close(); });
  } else {
    document.querySelectorAll('[data-ampliar]').forEach(function (b) { b.style.cursor = 'default'; });
  }

  // Formulario: arma el mensaje y lo abre en WhatsApp o en el correo
  var form = document.getElementById('cotizacion');
  if (!form) return;
  var sel = form.elements.servicio;
  var pedido = new URLSearchParams(location.search).get('servicio');
  if (pedido && sel.querySelector('option[value="' + pedido + '"]')) sel.value = pedido;

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var via = ev.submitter ? ev.submitter.value : 'wa';
    var f = form.elements;
    var error = form.querySelector('.formulario__error');
    if (!f.nombre.value.trim() || !f.mensaje.value.trim()) {
      error.hidden = false;
      (f.nombre.value.trim() ? f.mensaje : f.nombre).focus();
      return;
    }
    error.hidden = true;
    var servicio = sel.value ? sel.options[sel.selectedIndex].text : '';
    var lineas = ['Hola, COOPSAMWAS. Quisiera solicitar una cotización.', '', 'Nombre: ' + f.nombre.value.trim()];
    if (f.empresa.value.trim()) lineas.push('Empresa / institución: ' + f.empresa.value.trim());
    if (f.telefono.value.trim()) lineas.push('Teléfono: ' + f.telefono.value.trim());
    if (servicio) lineas.push('Servicio: ' + servicio);
    lineas.push('', f.mensaje.value.trim());
    var texto = lineas.join('\n');
    if (via === 'correo') {
      location.href = 'mailto:coopsamwasrl@gmail.com?subject=' +
        encodeURIComponent('Solicitud de cotización' + (servicio ? ': ' + servicio : '')) +
        '&body=' + encodeURIComponent(texto);
    } else {
      window.open('https://wa.me/50578471711?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    }
  });
})();
