import { samePerson } from './model.js';
import { hiddenReason } from './profilePolicy.js';
const person = (c) => c.person || c.id;
export function identityCheck(db, visible, v) {
  const values = { email: v.email?.trim(), phone: v.phone?.trim() };
  if (
    values.email &&
    db.people?.some(
      (p) => !p.inactive && p.email?.trim().toLowerCase() === values.email.toLowerCase(),
    )
  )
    return { employee: true };
  const ids = new Set(),
    matches = [];
  for (const c of db.candidates) {
    if (c.erased || !samePerson(c, values)) continue;
    ids.add(person(c));
    const row = visible.find((x) => x.id === c.id);
    if (!row || hiddenReason(c, db.profilePolicy)) continue;
    const fields = ['email', 'phone'].filter((k) => samePerson(row, { [k]: values[k] }));
    if (fields.length && !matches.some((m) => m.person === person(c)))
      matches.push({ person: person(c), id: c.id, name: row.name, fields });
  }
  if (!ids.size) return null;
  return { conflict: ids.size > 1, matches, id: ids.size === 1 ? matches[0]?.id : null };
}
export function resolveIdentity(db, a, { action, id, email, phone, note = '', at = Date.now() }) {
  const deny = () => {
    throw Error('Access denied.');
  };
  if (!a.can('manage') || a.field('contact') !== 2 || !id || !Number.isSafeInteger(at)) deny();
  const list = (db.identityReviews ??= []);
  if (action === 'submit') {
    const v = { email: email?.trim()?.toLowerCase(), phone: phone?.trim() };
    if (
      !v.email ||
      !v.phone ||
      !identityCheck(db, a.data.candidates, v)?.conflict ||
      list.some(
        (x) =>
          x.id === id ||
          (!x.closed && x.email === v.email && samePerson({ phone: x.phone }, { phone: v.phone })),
      )
    )
      deny();
    list.push({ id, ...v, by: a.identity, at });
  } else {
    const item = list.find((x) => x.id === id);
    if (
      !item ||
      item.closed ||
      action !== 'resolve' ||
      !a.has('ta_manager') ||
      !a.can('ta') ||
      a.identity === item.by ||
      !note.trim()
    )
      deny();
    const matches = db.candidates.filter(
      (x) => !x.erased && samePerson(x, { email: item.email, phone: item.phone }),
    );
    if (
      matches.some(
        (c) =>
          !a.data.candidates.some((row) => row.id === c.id) || hiddenReason(c, db.profilePolicy),
      )
    )
      deny();
    item.closed = { at, by: a.identity, note: note.trim() };
  }
  db.identityEvent = { action, id, email, phone, note, at };
}
