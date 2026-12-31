import { localModel } from './hybrid.js';
import { date, stages } from './model.js';
export function parseResume(text) {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const part = (pattern) =>
    lines
      .find((s) => pattern.test(s))
      ?.replace(pattern, '')
      .trim() || '';
  return {
    name: part(/^(full name|name|họ và tên|họ tên)\s*[:：]/i) || lines[0] || '',
    email: text.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] || '',
    phone: part(/^(phone|sđt|mobile|điện thoại)\s*[:：]/i),
    birthday: part(/^(dob|date of birth|ngày sinh)\s*[:：]/i),
    languages: part(/^(languages?|ngoại ngữ)\s*[:：]/i),
    years: part(/^(years of experience|số năm kinh nghiệm)\s*[:：]/i),
    gender: part(/^(gender|giới tính)\s*[:：]/i),
    seniority:
      part(/^(seniority|level|cấp bậc)\s*[:：]/i) ||
      text.match(/\b(junior|senior|middle|lead|intern)\b/i)?.[0] ||
      '',
    skills: part(/^(technical skills|skills|kỹ năng)\s*[:：]/i).replace(/[;|]/g, ','),
  };
}
export const days = (a, b = date()) =>
  a && b
    ? Math.max(0, Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 86400000))
    : null;
const mean = (ns) =>
  ns.length ? Math.round((ns.reduce((a, b) => a + b, 0) * 10) / ns.length) / 10 : null;
function group(items, key) {
  return [...new Set(items.map(key))].map((k) => [k, items.filter((c) => key(c) === k)]);
}
export const answeredOffers = (rows) =>
  rows.filter((c) => ['Accepted', 'Declined'].includes(c.offer?.state));
export function metrics(apps, jobs) {
  const job = (c) => jobs.find((j) => j.id === c.job);
  const hired = apps.filter((c) => c.stage === 'Hired');
  const stats = (list) => {
    const hires = list.filter((c) => c.stage === 'Hired');
    return {
      applications: list.length,
      people: new Set(list.map(c => c.person || c.person_id || c.id || c)).size,
      hires: hires.length,
      spend: list.reduce((n, c) => n + (Number(c.cost) || 0), 0),
      time: mean(hires.map((c) => days(c.applied, c.since)).filter((n) => n !== null)),
      onTime: hires.filter((c) => job(c)?.due >= c.since).length,
    };
  };
  const funnel = stages.slice(0, 5).map((stage, i) => {
    const entered = apps.filter(
      (c) =>
        c.history?.some((x) => x.stage === stage) ||
        (c.history?.length && c.history[0].stage === 'Attached'
          ? false
          : stages.indexOf(c.history?.[0]?.stage || c.rejectedAt || c.stage) >= i &&
            !!(c.rejectedAt || c.stage !== 'Rejected')),
    );
    const current = apps.filter((c) => c.stage === stage);
    return {
      stage,
      entered: entered.length,
      current: current.length,
      age: mean(current.map((c) => days(c.since)).filter((n) => n !== null)),
      lost: apps.filter((c) => c.rejectedAt === stage).length,
    };
  });
  const closed = apps.filter((c) => {
    // Someone freed from a closed position still belongs to that position's retrospective.
    const j = job(c) || jobs.find((x) => x.id === c.detached?.job);
    return j && (j.gate === 'Cancelled' || j.filled >= j.qty);
  });
  const rounds = group(
    closed
      .flatMap((c) => [c, ...(c.previousMeetings || [])])
      .filter((m) => m.status === 'Completed'),
    (m) => m.round || 'Interview',
  ).map(([name, list]) => ({
    name,
    total: list.length,
    pass: list.filter((m) => m.result === 'pass').length,
  }));
  const issued = answeredOffers(apps).map((c) => c.offer);
  return {
    ...stats(apps),
    funnel,
    rounds,
    accepted: issued.filter((o) => o.state === 'Accepted').length,
    issued: issued.length,
    reasons: group(
      closed.flatMap((c) => c.tags || []),
      (k) => k,
    )
      .map(([k, v]) => [k, v.length])
      .sort((a, b) => b[1] - a[1]),
    wins: group(
      hired.filter((c) => closed.includes(c)).flatMap((c) => c.skills),
      (k) => k,
    )
      .map(([k, v]) => [k, v.length])
      .sort((a, b) => b[1] - a[1]),
    finders: group(
      [...new Map(apps.filter(c=>c.finder).map(c=>[c.person||c.id,c])).values()],
      (c) => c.finder,
    ).map(([name, list]) => ({ name, ...stats(list) })),
    sources: group(apps, (c) => c.source).map(([name, list]) => ({ name, ...stats(list) })),
    owners: group(apps, (c) => c.owner || job(c)?.owner || '—').map(([name, list]) => ({
      name,
      ...stats(list),
    })),
  };
}
export async function resumeText(f,kind='cv') {
  if (/\.txt$/i.test(f.name)) return f.text();
  const arrayBuffer = await f.arrayBuffer();
  if (/\.docx$/i.test(f.name)) {
    const { default: mammoth } = await import('mammoth/mammoth.browser.min.js');
    return (await mammoth.extractRawText({ arrayBuffer })).value;
  }
  if (/\.pdf$/i.test(f.name)) {
    const { extractTextItems } = await import('unpdf');
    const { items } = await extractTextItems(new Uint8Array(arrayBuffer));
    const text=items
      .map((page) => page.map((item) => item.str + (item.hasEOL ? '\n' : ' ')).join(''))
      .join('\n');
    if(text.trim() || import.meta.env.VITE_LOCAL_PARSING!=='1') return text;
    const {getDocumentProxy,renderPageAsImage}=await import('unpdf');
    const pdf=await getDocumentProxy(new Uint8Array(await f.arrayBuffer()));
    try {
      if(pdf.numPages>10) throw Error('Parsing unavailable.');
      const pages=[];
      for(let i=1;i<=pdf.numPages;i++) {
        const url=await renderPageAsImage(pdf,i,{width:1050,toDataURL:true});
        const result=await localModel({kind,text:'',fields:['text'],image:url.split(',')[1]});
        if(typeof result.text!=='string') throw Error('Parsing unavailable.');
        pages.push(result.text);
      }
      return pages.join('\n');
    } finally { await pdf.destroy(); }
  }
  throw Error('Parsing unavailable. Enter details manually or use TXT.');
}
