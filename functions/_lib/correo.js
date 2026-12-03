// Envío de correos. Usa la API de Resend si RESEND_API_KEY está configurada; si no, solo deja constancia en el log.
export async function enviarCorreo(env, { para, asunto, texto }) {
  if (!env.RESEND_API_KEY) { console.log("[correo sin enviar: falta RESEND_API_KEY]", para, asunto); return { enviado: false }; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.CORREO_REMITENTE || "Jaguares E-Sports <avisos@jaguares-esports.example>", to: [para], subject: asunto, text: texto }),
  });
  return { enviado: r.ok };
}
