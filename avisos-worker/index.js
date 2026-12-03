// Worker con cron que dispara los avisos automáticos por correo una vez al día.
// Cloudflare Pages no tiene cron propio, por eso este Worker llama a /api/cron/avisos del sitio.
export default {
  async scheduled(_evento, env) {
    const r = await fetch(`${env.SITIO_URL}/api/cron/avisos`, { method: "POST", headers: { "x-cron-key": env.CRON_KEY } });
    console.log("avisos", r.status, await r.text());
  },
};
