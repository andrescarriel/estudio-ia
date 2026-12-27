// Copia privada opcional en la cuenta de Claude (solo en el artefacto y solo si la persona la activa).
let base = null, col = null, pend = new Map(), corriendo = false, oir = () => {};
export const nube = { disponible: false, activa: false, estado: 'apagada' };
const idDoc = k => k.replace(/[^\w-]/g, '_');
const pon = (e) => { nube.estado = e; oir(); };
export async function iniciarNube(avisar) {
  oir = avisar || oir; const c = globalThis.claude; if (!c?.use) return false;
  try { const [db, u] = await Promise.all([c.use('db'), c.use('user')]); const id = await u?.id(); if (!db || !id) return false; base = `data/users/${id}`; col = db.collection(base); nube.db = db; nube.disponible = true; oir(); return true; } catch { return false; }
}
/** Comprueba con una escritura real que esta cuenta puede guardar aquí: las cuentas invitadas por enlace pueden no poder. */
export async function probarNube(k, v) { try { await Promise.race([nube.db.doc(`${base}/${idDoc(k)}`).set({ k, at: Date.now(), j: JSON.stringify(v) }), new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), 10000))]); return true; } catch { return false; } }
/** Copia registros de perfil, gimnasio, sesión y borrador. Un documento por registro. */
export function encolar(ops) { if (!nube.activa || !nube.disponible) return; for (const [k, v] of ops) if (/^(perfil|gym|sesion|borrador):/.test(k)) pend.set(k, v); pon('pendiente'); correr(); }
async function correr() {
  if (corriendo) return; corriendo = true;
  while (pend.size) {
    const [k, v] = pend.entries().next().value; pend.delete(k);
    try { const d = nube.db.doc(`${base}/${idDoc(k)}`); await (v === undefined ? d.delete() : d.set({ k, at: Date.now(), j: JSON.stringify(v) })); }
    catch { if (!pend.has(k)) pend.set(k, v); pon('error'); corriendo = false; setTimeout(correr, 30000); return; }
  }
  corriendo = false; pon('al día');
}
export async function leerNube() { const s = await col.get(); return s.docs.map(d => d.data()).filter(d => d?.k && d.j).map(d => { try { return [d.k, JSON.parse(d.j)]; } catch { return null; } }).filter(Boolean); }
export async function subirTodo(ops) { nube.activa = true; encolar(ops); }
