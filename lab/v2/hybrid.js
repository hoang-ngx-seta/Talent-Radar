// The model may only propose values copied from this document. No workflow fields.
export const fieldsByKind = {
  jd: [
    'title',
    'grade',
    'client',
    'skills',
    'description',
    'responsibilities',
    'requirements',
    'preferred',
    'benefits',
    'contract',
  ],
  cv: ['name', 'email', 'phone', 'birthday', 'seniority', 'years', 'skills', 'languages'],
};
export async function localModel(payload) {
  if (import.meta.env.VITE_LOCAL_PARSING !== '1') throw Error('Model unavailable');
  const response = await fetch('/recruitment-parser', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw Error('Model unavailable');
  return response.json();
}
export async function hybrid(kind, text, rules, model = localModel) {
  const keys = fieldsByKind[kind];
  const labels = text.split(/\r?\n/).filter((line) => /^[^:：]{2,36}[:：]/.test(line.trim()));
  const template =
    labels.length >= 2 &&
    (kind === 'jd'
      ? !!(rules.title && (rules.skills || rules.client))
      : labels.some((x) => /^\s*(full name|name|họ tên|họ và tên)\s*[:：]/i.test(x)) &&
        !!(rules.email || rules.phone));
  const values = Object.fromEntries(keys.filter((k) => rules[k]).map((k) => [k, rules[k]]));
  const requested = keys.filter((k) => !template || !values[k]);
  const sources = Object.fromEntries(
    Object.keys(values).map((k) => [k, template ? 'template' : 'rule']),
  );
  let unavailable = false;
  if (requested.length && text.trim()) {
    try {
      const result = await model({ kind, text, fields: requested });
      for (const k of requested) {
        const value = result?.[k];
        if (typeof value !== 'string' || !value.trim() || !text.includes(value.trim())) continue;
        if (kind === 'cv' && (value.length > 500 || /[\r\n]/.test(value))) continue;
        if (k === 'years' && !/^\d+(\.\d+)?$/.test(value)) continue;
        values[k] = value.trim();
        sources[k] = 'AI';
      }
    } catch {
      unavailable = true;
    }
  }
  const evidence = {};
  for (const [key, value] of Object.entries(values)) {
    const offset = text.indexOf(value);
    if (offset >= 0) evidence[key] = { offset, length: value.length };
  }
  return { values, sources, evidence, template, unavailable };
}
