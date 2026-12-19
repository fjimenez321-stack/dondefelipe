/* ═══════════════════════════════════════════════════════════════
   El Mundo de Felipe · Cloud Functions · avisos de novedades
   ───────────────────────────────────────────────────────────────
   · suscribirToken: cuando un dispositivo activa los avisos (avisos.html)
     se guarda su token en push_tokens/{token}; aquí se suscribe al tema
     «novedades». Si el token no sirve, se borra.
   · desuscribirToken: al borrar el token (darse de baja) se quita del tema.
   · enviarAviso: cuando el profe crea avisos/{id} (desde avisos.html) se
     envía a todo el tema «novedades» y se anota el resultado en el aviso.
   Publicar:  firebase deploy --only functions   (ver firebase/LEEME.md)
   ═══════════════════════════════════════════════════════════════ */
const { setGlobalOptions } = require('firebase-functions/v2');
const { onDocumentCreated, onDocumentDeleted } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
const { FieldValue } = require('firebase-admin/firestore');

initializeApp();
// Misma región que Firestore (southamerica-east1, São Paulo).
setGlobalOptions({ region: 'southamerica-east1', maxInstances: 3 });

const TEMA = 'novedades';
const SITIO = 'https://dondefelipe.vercel.app/';

exports.suscribirToken = onDocumentCreated('push_tokens/{tok}', async (event) => {
  const snap = event.data; if (!snap) return;
  const token = snap.get('token');
  try {
    const r = await getMessaging().subscribeToTopic([token], TEMA);
    if (r.failureCount > 0) await snap.ref.delete();
  } catch (e) {
    console.warn('No se pudo suscribir el token:', e.message);
    await snap.ref.delete().catch(() => {});
  }
});

exports.desuscribirToken = onDocumentDeleted('push_tokens/{tok}', async (event) => {
  try { await getMessaging().unsubscribeFromTopic([event.params.tok], TEMA); } catch (e) { /* ya no existía */ }
});

exports.enviarAviso = onDocumentCreated('avisos/{id}', async (event) => {
  const snap = event.data; if (!snap) return;
  const d = snap.data();
  let url = String(d.url || '').trim();
  try { url = new URL(url || './', SITIO).href; } catch (e) { url = SITIO; }
  if (!url.startsWith(SITIO)) url = SITIO;   // solo enlaces del propio sitio
  try {
    const id = await getMessaging().send({
      topic: TEMA,
      // Solo «data»: el service worker del sitio (sw.js) arma la notificación.
      data: { titulo: String(d.titulo || 'El Mundo de Felipe'), cuerpo: String(d.cuerpo || ''), url },
      webpush: { headers: { Urgency: 'high', TTL: String(2 * 24 * 3600) } }
    });
    await snap.ref.update({ estado: 'enviado', mensajeId: id, enviadoEn: FieldValue.serverTimestamp() });
  } catch (e) {
    console.error('Error al enviar el aviso:', e);
    await snap.ref.update({ estado: 'error', error: String(e.message || e).slice(0, 300) });
  }
});
