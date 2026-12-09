// Worker con Cron Triggers (hora de Nicaragua = UTC-6):
//   12:00 UTC = 6:00 a. m.  -> resumen matutino
//   22:00 UTC = 4:00 p. m.  -> resumen vespertino
import { generarYGuardar } from '../lib/guardar.js';

export default {
  async scheduled(evento, env, ctx) {
    const turno = evento.cron === '0 22 * * *' ? 'vespertino' : 'matutino';
    ctx.waitUntil((async () => {
      const r = await generarYGuardar(env, { turno, avisar: true, ahora: new Date(evento.scheduledTime) });
      console.log(`Resumen ${r.turno} ${r.fecha}: ${r.total} noticias, aviso ${r.aviso}`);
    })());
  },
  async fetch() {
    return new Response('Monitoreo de medios: los informes se ven en https://monitoreo-medios.pages.dev', { status: 200 });
  },
};
