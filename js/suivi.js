const cle = () => 'otaworld_suivi_' + new Date().toISOString().slice(0, 10);
export const lireSuivi = () => {
  try { return JSON.parse(localStorage.getItem(cle())) || { rep: 0, ok: 0, serie: 0, record: 0, sessions: 0 }; }
  catch { return { rep: 0, ok: 0, serie: 0, record: 0, sessions: 0 }; }
};
export function suivre(juste) {
  const s = lireSuivi();
  if (juste === 'session') s.sessions++;
  else {
    s.rep++; s.serie = juste ? s.serie + 1 : 0;
    if (juste) s.ok++;
    s.record = Math.max(s.record, s.serie);
  }
  localStorage.setItem(cle(), JSON.stringify(s));
  return s;
}
