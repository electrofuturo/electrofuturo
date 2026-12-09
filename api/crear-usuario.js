/* Crea una cuenta (correo y contraseña) en Supabase Auth desde el portal admin.
   La llave service_role solo vive aquí, en el servidor (variable de Vercel SUPABASE_SERVICE_ROLE_KEY);
   nunca llega al navegador. Solo atiende a una sesión con rol admin (lo decide la base con ef_es_admin).
   GET  /api/crear-usuario → { configurada } para que el admin sepa si falta la variable.
   POST /api/crear-usuario  { correo, clave } con Authorization: Bearer <token de la sesión admin>. */

const SUPA_URL = 'https://etbmoehmjrgkzincqmis.supabase.co';
// Clave pública (anon), la misma de admin.html: solo sirve para preguntarle a la base si el token es de un admin.
const SUPA_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV0Ym1vZWhtanJna3ppbmNxbWlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA3Nzg1MjcsImV4cCI6MjEwNjM1NDUyN30.3mw7kw6PBFMPdrVScHWaH6iLBEDj7XgRycOCt2Gz8yY';
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

async function esAdmin(token) {
  const r = await fetch(SUPA_URL + '/rest/v1/rpc/ef_es_admin', {
    method: 'POST', headers: { apikey: SUPA_ANON, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}' });
  return r.ok && (await r.json().catch(() => false)) === true;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const servicio = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (req.method === 'GET') return res.status(200).json({ configurada: Boolean(servicio) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });
  if (!servicio) return res.status(503).json({ error: 'Falta la variable SUPABASE_SERVICE_ROLE_KEY en Vercel.' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token || !(await esAdmin(token).catch(() => false))) return res.status(403).json({ error: 'Solo un administrador puede crear cuentas.' });

  const b = req.body || {};
  const correo = String(b.correo || '').trim().toLowerCase(), clave = String(b.clave || '');
  if (!CORREO.test(correo) || correo.length > 120) return res.status(400).json({ error: 'Correo no válido.' });
  if (clave.length < 10 || clave.length > 72) return res.status(400).json({ error: 'La contraseña debe tener entre 10 y 72 caracteres.' });

  const r = await fetch(SUPA_URL + '/auth/v1/admin/users', {
    method: 'POST', headers: { apikey: servicio, Authorization: 'Bearer ' + servicio, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: correo, password: clave, email_confirm: true }) });
  const j = await r.json().catch(() => ({}));
  if (r.ok) return res.status(201).json({ ok: true, id: j.id });
  if (r.status === 422 && /already|exists|registered/i.test(j.msg || j.message || j.error_code || '')) {
    return res.status(409).json({ error: 'Ya existe una cuenta con ese correo.' });
  }
  return res.status(502).json({ error: (j.msg || j.message || 'Supabase no creó la cuenta') + '' });
};
