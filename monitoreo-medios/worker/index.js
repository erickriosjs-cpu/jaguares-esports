// Worker con Cron Trigger: genera el informe todos los días a las 6:00 a. m. de Nicaragua (12:00 UTC).
import { generarYGuardar } from '../lib/guardar.js';

export default {
  async scheduled(evento, env, ctx) {
    ctx.waitUntil((async () => {
      const r = await generarYGuardar(env, { avisar: true });
      console.log(`Informe ${r.fecha}: ${r.total} noticias, aviso ${r.aviso}`);
    })());
  },
  async fetch() {
    return new Response('Monitoreo de medios: el informe se ve en la página de Pages.', { status: 200 });
  },
};
