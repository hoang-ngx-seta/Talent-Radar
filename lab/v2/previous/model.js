export const roles = [
  'CEO',
  'CPO',
  'TA Manager',
  'Recruiter',
  'Hiring Manager',
  'Super Admin',
  'Member',
];
export const stages = ['New', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected', 'Pool'];
export const date = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
};
export const fmt = (d) =>
  d
    ? new Date(d.slice(0, 10) + 'T12:00').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : 'No date';
export const split = (s) => [
  ...new Set(
    s
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean),
  ),
];
export function seed() {
  const jobs = [
    ['Aeris', 'Platform Engineer', 'AWS, Kubernetes, Go', 5, 3, 2],
    ['AVIA', 'Product Designer', 'Figma, Research', 3, 5, 1],
    ['Commerce Canal', 'Frontend Engineer', 'React, TypeScript', 6, 9, 3],
    ['Motion Global', 'Data Engineer', 'Python, SQL, AWS', 4, 12, 1],
    ['GridBeyond', 'QA Engineer', 'Playwright, TypeScript', 3, 15, 2],
    ['Iota', 'Delivery Lead', 'Agile, Delivery', 2, 18, 1],
    ['Aeris', 'Backend Engineer', 'Java, Spring', 3, 23, 0, 'CPO'],
    ['AVIA', 'Business Analyst', 'SQL, Research', 2, 27, 0, 'CEO'],
    ['Iota', 'Cloud Architect', 'Azure, Terraform', 2, 30, 1],
    ['Commerce Canal', 'Mobile Engineer', 'Swift, iOS', 2, 39, 1],
  ].map(([client, title, skills, qty, due, filled, gate], i) => ({
    id: 'j' + i,
    client,
    title,
    skills: split(skills),
    qty,
    due: date(due),
    filled,
    gate: gate || 'Approved',
    owner: i % 2 ? 'Mai Tran' : 'Linh Pham',
  }));
  const people = [
    ['Quang Le', 'Platform Engineer', 'AWS, Go, Kubernetes'],
    ['Tuan Vu', 'DevOps Engineer', 'AWS, Terraform'],
    ['My Nguyen', 'Product Designer', 'Figma, Research'],
    ['Sofia Chen', 'Frontend Engineer', 'React, TypeScript'],
    ['Minh Do', 'Data Engineer', 'SQL, Python'],
    ['Khoa Phan', 'QA Engineer', 'Playwright, TypeScript'],
    ['Ivy Tran', 'Scrum Master', 'Agile, Delivery'],
    ['Liam Pham', 'Backend Engineer', 'Java, Spring'],
    ['Khanh Ho', 'Cloud Engineer', 'Azure, Terraform'],
    ['Anna Le', 'Developer', 'Swift, iOS'],
    ['Van Bui', 'Product Designer', 'Figma'],
    ['Robin Ha', 'Data Analyst', 'SQL, Research'],
  ].map(([name, title, skills], i) => ({
    id: 'p' + i,
    name,
    title,
    skills: split(skills),
    load: 0,
    project: '',
    free: date(i < 5 ? 0 : i - 4),
  }));
  for (const j of jobs)
    for (let n = 0; n < j.filled; n++) {
      const i = people.length;
      people.push({
        id: 'p' + i,
        name: [
          'Duy Tran',
          'Chau Vo',
          'Linh Dang',
          'Alex Ho',
          'Huy Lam',
          'Bao Nguyen',
          'Chi Le',
          'Son Tran',
          'Jenny Dao',
          'Viet Ly',
          'Dylan Huynh',
          'Mai Truong',
        ][i - 12],
        title: j.title,
        skills: j.skills,
        load: 100,
        project: j.client,
        job: j.id,
        free: null,
      });
    }
  const names = [
    'Alex Le',
    'Hana Phan',
    'Ben Vu',
    'Elena Tran',
    'Jamie Ho',
    'Linh Vu',
    'Kai Nguyen',
    'Anna Duong',
    'Julio Vandervort',
    'An Nguyen',
    'Chloe Lin',
    'Chris Le',
    'Hai Dang',
    'Emily Do',
    'Tim Vu',
    'Minh Hoang',
    'Dan Tran',
    'Ha Nguyen',
    'Sam Pham',
    'Nhi Phan',
  ];
  const candidates = names.map((name, i) => {
    const job = jobs[[0, 1, 2, 3, 4, 5, 0, 2, 1, 3, 4, 1, 2, 0, 5, 8, 9, 3, 1, 2][i]];
    const stage = stages[[2, 1, 3, 2, 0, 1, 0, 2, 2, 1, 2, 3, 0, 1, 5, 1, 0, 6, 6, 5][i]];
    return {
      id: 'c' + i,
      name,
      job: job.id,
      stage,
      source: ['Referral', 'LinkedIn', 'Inbound', 'Agency'][i % 4],
      skills: job.skills.slice(0, i % 3 === 0 ? 1 : 3),
      rating: i % 3 === 0 || stage === 'New' ? null : 3 + (i % 3),
      applied: date(-i - 3),
      since: date(-i % 6),
      meeting: stage === 'Interview' ? date((i % 4) - 1) + 'T' + (i % 2 ? '14' : '10') + ':30' : '',
      notes: [],
      consent: i % 6 ? 'Granted' : 'Pending',
      events: ['Application received'],
    };
  });
  return { jobs, people, candidates, log: [], version: 1 };
}
export const gap = (j) => Math.max(0, j.qty - j.filled);
export const fit = (p, j) =>
  j.skills.filter((s) => p.skills.some((a) => s.toLowerCase() === a.toLowerCase()));
export const available = (p) => p.load === 0 && !!p.free && !p.over;
export const eligible = (p, j) =>
  available(p) &&
  (!j.due || p.free <= j.due) &&
  j.skills.length > 0 &&
  fit(p, j).length === j.skills.length;
export function coverage(jobs, people) {
  const used = new Set();
  return [...jobs]
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))
    .map((j) => {
      const options = people.filter((p) => !used.has(p.id) && eligible(p, j)).slice(0, gap(j));
      for (const p of options) used.add(p.id);
      return { ...j, options, missing: gap(j) - options.length };
    });
}
export function scoped(db, role) {
  const member = role === 'Member',
    hm = role === 'Hiring Manager',
    rec = role === 'Recruiter';
  const jobs = db.jobs.filter((j) =>
    member
      ? db.candidates.some((c) => c.job === j.id && ['c0', 'c3'].includes(c.id))
      : hm
        ? j.client === 'Aeris'
        : rec
          ? j.owner === 'Linh Pham'
          : true,
  );
  const candidates = db.candidates.filter(
    (c) => jobs.some((j) => j.id === c.job) && (!member || ['c0', 'c3'].includes(c.id)),
  );
  const people = member
    ? db.people.filter((p) => p.id === 'p0')
    : db.people.filter((p) => !hm || p.project === 'Aeris' || available(p));
  return { jobs, candidates, people };
}
export function allocate(db, jid, pid) {
  const j = db.jobs.find((x) => x.id === jid),
    p = db.people.find((x) => x.id === pid);
  if (!j || !p || !gap(j) || j.gate !== 'Approved' || !available(p) || !eligible(p, j))
    throw Error('This match is no longer available.');
  p.load = 100;
  p.project = j.client;
  p.job = jid;
  p.start = j.due || p.free;
  p.free = null;
  j.filled++;
}
export function advance(db, id, stage) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  if (!c || !j || ['Hired', 'Rejected'].includes(c.stage) || !gap(j) || j.gate !== 'Approved')
    throw Error('This application is no longer open.');
  if (stage === 'Hired') {
    if (c.stage !== 'Offer') throw Error('An offer is required.');
    j.filled++;
    db.people.push({
      id: 'hire-' + id,
      name: c.name,
      title: j.title,
      skills: c.skills,
      load: 100,
      project: j.client,
      job: j.id,
      start: j.due || date(),
      free: null,
    });
  }
  c.stage = stage;
  c.since = date();
  c.events.unshift('Moved to ' + stage);
}
