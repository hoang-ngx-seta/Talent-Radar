import { normalizedRate, historyEntry } from './evaluation.js';
import { freeSources } from './seats.js';
import { flushSync } from 'react-dom';
import React, { useState } from 'react';
import demoCV from './demo-cv.txt?url';
import demoJD from './demo-jd.txt?url';
import { useLanguage } from './i18n.js';
import { parseResume, resumeText } from './insights.js';
import { date, gap, samePerson, split } from './model.js';
import { Action, Field } from './Planning.jsx';
import { matches } from './workflow.js';

const cities = {
  North:
    'Bắc Ninh|Cao Bằng|Hà Nội|Hưng Yên|Hải Phòng|Lai Châu|Lào Cai|Lạng Sơn|Ninh Bình|Phú Thọ|Quảng Ninh|Sơn La|Thái Nguyên|Tuyên Quang|Điện Biên',
  Central:
    'Gia Lai|Huế|Hà Tĩnh|Khánh Hòa|Lâm Đồng|Nghệ An|Quảng Ngãi|Quảng Trị|Thanh Hóa|Đà Nẵng|Đắk Lắk',
  South: 'An Giang|Cà Mau|Cần Thơ|Hồ Chí Minh|Tây Ninh|Vĩnh Long|Đồng Nai|Đồng Tháp',
};
export const regions = Object.fromEntries(
  Object.entries(cities).flatMap(([region, list]) => list.split('|').map((city) => [city, region])),
);
const levels = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior', 'Lead', 'Expert'];
const sources = [
  'LinkedIn',
  'Referral',
  'Inbound',
  'Agency',
  'Alumni',
  'CareerLink',
  'Email',
  'External reference',
  'Facebook',
  'Headhunt',
  'ITviec',
  'TopCV',
  'VietnamWorks',
  'Website',
  'Other',
];
const recruiters = ['Linh Pham', 'Mai Tran'];
export const managers = {
  Aeris: 'Duy Tran',
  AVIA: 'Chau Vo',
  'Commerce Canal': 'Linh Dang',
  'Motion Global': 'Khanh Ho',
  GridBeyond: 'Minh Do',
  Iota: 'Tuan Vu',
};
function Choice({ label, name, items, optional = false, ...props }) {
  const { tr } = useLanguage();
  return (
    <label>
      {tr(label)}
      <select name={name} required={!optional} {...props}>
        {(optional || props.defaultValue === '') && <option value="">—</option>}
        {items.map((k) => (
          <option key={k} value={k}>
            {tr(k)}
          </option>
        ))}
      </select>
    </label>
  );
}
function City({ work = false, initial = '' }) {
  const { tr } = useLanguage(),
    [city, set] = useState(initial);
  return (
    <div className="workpair">
      <Choice
        name="city"
        label={work ? 'Work location' : 'Province or city'}
        items={Object.keys(regions).sort((a, b) => a.localeCompare(b, 'vi'))}
        optional={!work}
        defaultValue={city}
        onChange={(e) => set(e.target.value)}
      />
      <label>
        {tr('Region')}
        <input readOnly value={tr(regions[city] || '—')} />
      </label>
    </div>
  );
}
function Group({ title, children }) {
  const { tr } = useLanguage();
  return (
    <fieldset className="intake">
      <legend>{tr(title)}</legend>
      {children}
    </fieldset>
  );
}
function Texts({ data, labels, required = false }) {
  const { tr } = useLanguage();
  return Object.entries(labels).map(([name, label]) => (
    <label key={name}>
      {tr(label)}
      <textarea name={name} defaultValue={data[name] || ''} required={required} />
    </label>
  ));
}
const normalizeDate = (v) => v?.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1') || '';
const getData = (f) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(f);
  });
function Contacts({ db }) {
  const { tr } = useLanguage(),
    [rows, set] = useState([]);
  return (
    <>
      {rows.map((id) => (
        <div className="contactPair" key={id}>
          <Choice label="Contact method" name="method" items={choices(db, 'Contact method')} />
          <Field name="detail" label="Contact details" pattern=".*\S.*" />
          <button type="button" onClick={() => set(rows.filter((k) => k !== id))}>
            {tr('Remove')}
          </button>
        </div>
      ))}
      <button type="button" onClick={() => set([...rows, crypto.randomUUID()])}>
        {tr('Add contact')}
      </button>
    </>
  );
}
export function Applicant({ d, targets }) {
  const { tr, lang } = useLanguage(),
    [part, selectPart] = useState(0),
    [file, pick] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [job, choose] = useState(targets.find((j) => j.id === d.route.id) || targets[0]),
    [consent, grant] = useState(false),
    [duplicate, warn] = useState(false);
  const form = React.useRef();
  const [revision, bump] = useState(0);
  async function read(f) {
    if (file) {
      bump((n) => n + 1);
      for (const el of form.current.elements) {
        if (!el.name || ['job', 'owner'].includes(el.name)) continue;
        if (el.name === 'position') {
          el.value = job.title;
          continue;
        }
        if (el.type === 'checkbox') el.checked = false;
        else el.value = el.name === 'cost' ? '0' : '';
      }
      grant(false);
      warn(false);
    }
    pick(null);
    fail('');
    if (!f) return;
    if (f.size > 1048576) return fail('Maximum file size is 1 MB.');
    if (!/\.(pdf|docx?|txt|png|jpe?g)$/i.test(f.name)) return fail('Unsupported file type.');
    wait(true);
    try {
      const data = await getData(f);
      let raw = '';
      try {
        raw = await resumeText(f);
      } catch {}
      if (!raw.trim()) fail('Attachment retained. Enter the fields manually.');
      else {
        const fields = parseResume(raw);
        for (const [key, value] of Object.entries(fields)) {
          const el = form.current.elements.namedItem(key);
          if (el && value && (!el.value || el.value === el.dataset.imported)) {
            const text = key === 'birthday' ? normalizeDate(value) : value;
            el.value = text;
            el.dataset.imported = el.value;
          }
        }
      }
      pick({ name: f.name, data });
      checkContact();
    } catch {
      fail('Could not read the file.');
    } finally {
      wait(false);
    }
  }
  if (!job) return <p>{tr('No open positions.')}</p>;
  const checkContact = () => warn(exists(Object.fromEntries(new FormData(form.current))));
  const exists = (v) => d.db.candidates.some((c) => c.job === v.job && samePerson(c, v));
  return (
    <div
      className="intakeWrap applicantBuilder"
      onInvalidCapture={(e) => {
        if (
          form.current.querySelector('input:invalid,select:invalid,textarea:invalid') !== e.target
        ) {
          e.preventDefault();
          return;
        }
        flushSync(() => selectPart(Number(e.target.closest('[data-part]').dataset.part)));
      }}
    >
      <Action
        className="jdBuilder"
        footer={(message, locked) => (
          <footer className="jdFoot">
            {message && <span role="alert">{message}</span>}
            {part > 0 && (
              <button type="button" onClick={() => selectPart(part - 1)}>
                {tr('Previous')}
              </button>
            )}
            {part < 2 ? (
              <button
                type="button"
                className="primary"
                key="next"
                onClick={() => selectPart(part + 1)}
              >
                {tr('Next')}
              </button>
            ) : (
              <button type="submit" className="primary" key="save" disabled={locked}>
                {tr('Add to pipeline')}
              </button>
            )}
          </footer>
        )}
        formRef={form}
        disabled={busy}
        label="Add to pipeline"
        run={(v, fd) => {
          const profileError = (message) => {
            selectPart(0);
            throw Error(message);
          };
          if (!file) profileError('Attach a CV before saving.');
          if (!v.name.trim() || !v.position.trim()) profileError('Enter a name and position.');
          if (!v.email && !v.phone.trim()) profileError('Enter email or phone.');
          if (
            v.phone &&
            (!/^\+?[\d .()-]+$/.test(v.phone) || !/^\d{7,15}$/.test(v.phone.replace(/\D/g, '')))
          ) {
            profileError('Invalid phone number.');
          }
          if (v.receipt && !v.email) profileError('Email required for acknowledgement.');
          if (exists(v)) profileError('Application already exists.');
          const id = crypto.randomUUID(),
            events = ['Application received'];
          if (v.receipt) events.unshift('Sample acknowledgement prepared');
          const contacts = fd
            .getAll('method')
            .map((method, i) => ({ method, value: fd.getAll('detail')[i] }));
          delete v.method;
          delete v.detail;
          d.write(
            'Application received',
            (db) =>
              db.candidates.push({
                ...v,
                owner: job.owner,
                seat: +v.seat || undefined,
                id,
                contacts,
                region: regions[v.city],
                cv: file,
                name: v.name.trim(),
                skills: split(v.skills),
                rating: null,
                stage: 'New',
                applied: date(),
                since: date(),
                events,
                notes: [],
                consent: consent ? 'Granted' : 'Pending',
                consentLog: consent
                  ? { source: 'Self submission', at: new Date().toISOString(), policy: 'Demo v1' }
                  : null,
              }),
            () => d.nav('candidates', { modal: 'candidate', id }),
          );
        }}
      >
        <div className="requestTabs">
          {(lang === 'vi'
            ? ['Hồ sơ', 'Năng lực', 'Nguồn & lưu hồ sơ']
            : ['Profile', 'Qualifications', 'Source & consent']
          ).map((label, i) => (
            <button type="button" key={i} aria-pressed={part === i} onClick={() => selectPart(i)}>
              {label}
            </button>
          ))}
        </div>
        <div className="jdBody">
          <section data-part="0" hidden={part !== 0}>
            <Group title="Candidate CV">
              <a href={demoCV} download="demo-cv.txt">
                {tr('Download sample CV')}
              </a>
              <small>
                {lang === 'vi' ? 'Chỉ dùng CV mẫu / Tối đa 1 MB' : 'Sample CV only / 1 MB max'}
              </small>
              <input
                required
                aria-label="CV"
                type="file"
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
                disabled={busy}
                onChange={(e) => read(e.target.files[0])}
              />
              {busy && <small>{tr('Loading…')}</small>}
              {error && <p role="alert">{tr(error)}</p>}
              <label>
                {tr('Position')}
                <select
                  name="job"
                  value={job.id}
                  onChange={(e) => {
                    choose(targets.find((j) => j.id === e.target.value));
                    warn(false);
                  }}
                >
                  {targets.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} ({j.client})
                    </option>
                  ))}
                </select>
              </label>
              {job.sources && (
                <label>
                  {tr('Opening')}
                  <select required name="seat">
                    {freeSources(job, 'open').map((k) => (
                      <option key={k} value={k}>
                        #{k} {job.offerBands?.find((b) => b.seat === k)?.high} USD
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="workpair">
                <Field
                  name="position"
                  key={job.id}
                  label="Applied position"
                  defaultValue={job.title}
                />
                <Field name="name" label="Candidate name" />
              </div>
            </Group>
            <Group title="Contact information">
              <small>{tr('Enter email or phone.')}</small>
              <div className="workpair">
                <Field
                  label="Email"
                  name="email"
                  type="email"
                  required={false}
                  onBlur={checkContact}
                />
                <Field
                  label="Phone"
                  name="phone"
                  type="tel"
                  required={false}
                  onBlur={checkContact}
                />
              </div>
              {duplicate && <p role="alert">{tr('Application already exists.')}</p>}
              <City key={revision} />
              <div className="workpair">
                <Field
                  label="Date of birth"
                  name="birthday"
                  type="date"
                  max={date()}
                  required={false}
                />
                <Field label="Gender" name="gender" required={false} />
              </div>
              <Contacts key={`contacts-${revision}`} db={d.db} />
            </Group>
          </section>
          <section data-part="1" hidden={part !== 1}>
            <Group title="Qualifications">
              <div className="workpair">
                <Choice
                  name="seniority"
                  label="Seniority"
                  items={choices(d.db, 'Seniority')}
                  defaultValue=""
                />
                <Field
                  name="years"
                  label="Years of experience"
                  type="number"
                  min={0}
                  step="any"
                  required={false}
                />
              </div>
              <Field name="skills" label="Skills, separated by commas" required={false} />
              <Field name="languages" label="Languages" required={false} />
            </Group>
          </section>
          <section data-part="2" hidden={part !== 2}>
            <Group title="Sourcing and ownership">
              <div className="workpair">
                <Choice label="Sourced by" name="finder" items={team(d.db)} optional />
                <Choice
                  label="Assigned recruiter"
                  name="owner"
                  items={[job.owner]}
                  defaultValue={job.owner}
                  key={job.id}
                />
              </div>
              <div className="workpair">
                <Choice
                  label="Source"
                  name="source"
                  items={choices(d.db, 'Source')}
                  defaultValue=""
                />
                <Field label="Referred by" name="referrer" required={false} />
              </div>
              <div className="workpair">
                <Field
                  label="Source spend (USD)"
                  name="cost"
                  type="number"
                  min="0"
                  defaultValue="0"
                />
                {d.access.field('expected') === 2 && (
                  <Field label="Expected salary" name="expected" required={false} />
                )}
              </div>
              <Field label="Available from" name="available" type="date" required={false} />
              <Texts data={{}} labels={{ extraNote: 'Additional notes' }} />
              <label className="row">
                <input type="checkbox" name="receipt" />
                {tr('Prepare CV receipt email (sample only)')}
              </label>
            </Group>
            <Group title="Data consent">
              <label className="row">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => grant(e.target.checked)}
                />
                {tr('Submitted directly by the candidate')}
              </label>
              <small>
                {tr(
                  consent
                    ? 'Consent recorded on save.'
                    : 'Pending consent. Interview scheduling is blocked.',
                )}
              </small>
              <Field
                name="retainUntil"
                type="date"
                min={date()}
                label="Retention deadline"
                required={false}
              />
              {file && (
                <label key={file.name} className="row">
                  <input required type="checkbox" />
                  {tr('I reviewed the extracted fields.')}
                </label>
              )}
            </Group>
          </section>
        </div>
      </Action>
    </div>
  );
}

export const jdLabels = {
  description: 'About the role',
  responsibilities: 'Responsibilities',
  requirements: 'Requirements',
  preferred: 'Nice to have',
  benefits: 'Benefits',
};
const priorities = ['High', 'Medium', 'Low'];
export function readJD(text) {
  const fields = {},
    keys = {
      title: 'title|job title|vị trí cần tuyển|vị trí',
      grade: 'grade|level|cấp bậc',
      client: 'project|dự án',
      skills: 'skills|kỹ năng',
      description: 'about|job description|mô tả công việc|mô tả',
      responsibilities: 'responsibilities|trách nhiệm',
      requirements: 'requirements|yêu cầu công việc|yêu cầu',
      preferred: 'nice to have|điểm cộng',
      benefits: 'benefits|lợi ích|phúc lợi',
      contract: 'contract|loại hợp đồng',
    };
  let current = '';
  for (const line of text.split(/\r?\n/)) {
    const key = Object.keys(keys).find((k) =>
      new RegExp(`^(${keys[k]})\\s*[:：]`, 'i').test(line.trim()),
    );
    if (key) {
      current = key;
      fields[key] = line.slice(line.search(/[:：]/) + 1).trim();
    } else if (current in jdLabels) fields[current] += `\n${line}`;
  }
  if (!Object.keys(fields).length) fields.description = text.trim();
  return fields;
}
export function Picks({ list, ids, set, max }) {
  const { tr, fmt } = useLanguage();
  return list.length ? (
    list.map((x) => (
      <label key={x.id} className="row">
        <input
          type="checkbox"
          checked={ids.includes(x.id)}
          disabled={!ids.includes(x.id) && ids.length >= max}
          onChange={(e) => set(e.target.checked ? [...ids, x.id] : ids.filter((id) => id !== x.id))}
        />
        <span>
          {x.name}
          <small>{x.skills.join(', ')}</small>
          {x.fit && (
            <small>
              {x.fit.verify.length
                ? tr('Unverified skills')
                : tr('Verified fit') + ' ' + x.fit.score + '%'}{' '}
              {x.fit.bonus.length > 0 && ' / + ' + x.fit.bonus.join(', ')}{' '}
              {x.fit.verify.length > 0 && tr('Verify level') + ' ' + x.fit.verify.join(', ')}
            </small>
          )}
        </span>
        <small>{x.free ? fmt(x.free) : tr('Confirm availability')}</small>
      </label>
    ))
  ) : (
    <small>{tr('No matches')}</small>
  );
}
export function RequestForm({ d, original }) {
  const proxy = d.rec && !original;
  const managersForRequest = [
    { id: 'hiring_manager', name: 'Hiring Manager' },
    ...(d.db.directory || []).filter(
      (u) => !u.disabled && u.roles?.includes('hiring_manager') && u.id !== d.access.identity,
    ),
  ];

  const [selected, pick] = useState(original?.hmInternal || []),
    [talents, choose] = useState(original?.hmTalent || []),
    [qty, count] = useState(original?.qty || 1);
  const projects = [
    ...new Set([
      ...choices(d.db, 'Project'),
      ...d.jobs.flatMap((j) => [j.project, j.client]).filter(Boolean),
      'N/A',
    ]),
  ];
  const [people, suggest] = useState([]);
  const [currency, setCurrency] = useState(original?.currency || 'USD'),
    [unit, setUnit] = useState(original?.unit || 'Month');
  const [requiredSkills, setSkills] = useState(original?.skills || []);
  const minimums = (skills, data) =>
    Object.fromEntries(skills.map((s, i) => [s, +data.get('level' + i) || +data.get('minimum')]));
  React.useEffect(() => {
    if (original) preview();
  }, []);

  const { tr } = useLanguage(),
    [kind, setKind] = useState(original?.kind || 'new'),
    [project, setProject] = useState(original?.client || ''),
    [busy, wait] = useState(false),
    [message, notify] = useState('');
  const ref = React.useRef();
  const [pool, show] = useState(null),
    [external, requestExternal] = useState(!!original?.external);
  function preview() {
    if (!ref.current) return;
    const data = new FormData(ref.current);
    const skills = split(String(data.get('skills') || ''));
    setSkills(skills);
    const criteria = {
      ...Object.fromEntries([...data].filter(([k]) => k.startsWith('years'))),
      id: original?.id,
      skills,
      minimum: minimums(skills, data),
      bonus: split(data.get('bonus') || ''),
    };
    const options = d.talentMatches(criteria);
    suggest(options);
    choose((ids) => ids.filter((id) => options.some((c) => c.id === id)));
    const internal = skills.length
      ? matches(d.visible, {
          ...criteria,
          due: data.get('due'),
        })
      : null;
    show(internal);
    pick((ids) => ids.filter((id) => internal?.some((p) => p.id === id)));
    count(+data.get('qty'));
  }
  async function load(f) {
    if (!f) return;
    wait(true);
    try {
      if (f.size > 1048576) throw Error('Maximum file size is 1 MB.');
      const text = await resumeText(f);
      if (!text.trim()) throw Error('Parsing unavailable. Enter details manually or use TXT.');
      const fields = readJD(text);
      for (const [k, value] of Object.entries(fields)) {
        if (k === 'client') {
          if (!project && projects.includes(value)) setProject(value);
          continue;
        }
        const el = ref.current.elements.namedItem(k);
        if (el && !el.value) el.value = value;
      }
      preview();
      notify('Review the imported fields before submission.');
    } catch {
      notify(
        f.size > 1048576
          ? 'Maximum file size is 1 MB.'
          : 'Parsing unavailable. Enter details manually or use TXT.',
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="intakeWrap">
      <Action
        label={proxy ? 'Request HM confirmation' : 'Send to TA Manager'}
        formRef={ref}
        disabled={busy}
        run={(v) => {
          const id = crypto.randomUUID(),
            client = project.trim(),
            skills = split(v.skills);
          if (!skills.length) throw Error('Enter at least one skill.');
          if (!client || !v.title.trim()) throw Error('Enter a name and position.');
          if (
            v.kind === 'backfill' &&
            d.db.jobs.some(
              (j) =>
                j.id !== original?.id &&
                j.vacancy?.trim().toLowerCase() === v.vacancy.trim().toLowerCase() &&
                !['Declined', 'Cancelled'].includes(j.gate) &&
                gap(j) > 0,
            )
          )
            throw Error('Position already requested.');
          if (selected.length + talents.length > +v.qty) throw Error('Outside funded headcount.');
          if (v.external && pool?.length > selected.length && !v.hmReason?.trim())
            throw Error('Reason required');
          d.write(
            ['Submitted', v.title, 'for review'].join(' '),
            (n) => {
              const monthly = normalizedRate(v);
              if (v.endDate && v.endDate < v.due) throw Error('End date precedes start date.');
              const payload = {
                ...v,
                id: original?.id || id,
                requesterName: d.access.user?.name || d.role,
                hmInternal: selected,
                hmTalent: talents,
                hmRate: monthly,
                inputRate: +v.monthly || null,
                bonus: split(v.bonus || ''),
                external: !!v.external,
                hmReason: v.hmReason || '',
                project: client === 'N/A' ? '' : client,
                client,
                am: managers[client] || v.am,
                region: regions[v.city],
                qty: +v.qty,
                chance: v.demandType === 'Confirmed' ? 100 : 75,
                monthly,
                minimum: minimums(skills, new Map(Object.entries(v))),
                skills,
                filled: 0,
                gate: 'TA Manager',
                workflow: true,
                funded: 0,
                requestedBy: d.role,
                history: [
                  {
                    role: d.role,
                    actor: d.access.user?.name,
                    gate: 'TA Manager',
                    time: Date.now(),
                  },
                ],
                demandType: v.kind === 'backfill' ? 'Backfill' : v.demandType,
                owner: null,
              };
              if (original) {
                const row = n.jobs.find((x) => x.id === original.id);
                if (row.gate !== 'Hiring Manager' || row.requesterId !== d.access.identity)
                  throw Error('Access denied.');
                const revision = {
                  hmConfirmed: true,
                  ...payload,
                  owner: row.owner,
                  funded: row.funded,
                  monthly:
                    (row.monthly ?? null) === (row.hmRate ?? null) ? payload.hmRate : row.monthly,
                  reason: null,
                  criteria: skills,
                };
                revision.history = [
                  ...(row.history || []),
                  historyEntry(row, { ...row, ...revision }, d.role, d.access.user?.name),
                ];
                Object.assign(row, revision);
              } else n.jobs.push(payload);
            },
            () => d.nav('demand', { modal: 'job', id: original?.id || id }),
          );
        }}
      >
        {proxy && (
          <p>{tr('The hiring manager must confirm this request before recruitment reviews it.')}</p>
        )}
        <Group title="Hiring request">
          {proxy && (
            <label>
              {tr('Confirming hiring manager')}
              <select name="hmId" required>
                {managersForRequest.map((u) => (
                  <option key={u.id} value={u.id}>
                    {tr(u.name)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <a href={demoJD} download="demo-jd.txt">
            {tr('Download sample JD')}
          </a>
          <label>
            {tr('Import JD')}
            <input
              type="file"
              disabled={busy}
              accept=".txt,.pdf,.docx"
              onChange={(e) => load(e.target.files[0])}
            />
          </label>
          <small>
            {tr(
              busy
                ? 'Loading…'
                : message || 'PDF, DOCX or TXT up to 1 MB. Only blank fields are filled.',
            )}
          </small>
          <div className="workpair">
            <Field label="Position title" name="title" defaultValue={original?.title} />
            <Field name="grade" label="Grade" defaultValue={original?.grade} required={false} />
          </div>
          <div className="workpair">
            <label>
              {tr('Project')}
              <select
                name="client"
                required
                value={project}
                onChange={(e) => setProject(e.target.value)}
              >
                <option value="">{tr('Choose a project')}</option>
                {projects.map((p) => (
                  <option key={p} value={p}>
                    {p === 'N/A' ? tr('N/A — No project yet') : p}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Account manager"
              key={managers[project] || 'custom'}
              name="am"
              defaultValue={managers[project] || ''}
              readOnly={Boolean(managers[project])}
              required={false}
            />
          </div>
          <City work initial={original?.city} />
          <div className="workpair">
            <Choice
              name="priority"
              label="Priority"
              items={priorities}
              defaultValue={original?.priority || 'Medium'}
            />
            <label>
              {tr('Hiring type')}
              <select
                name="kind"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value);
                  if (e.target.value === 'backfill') {
                    count(1);
                    pick([]);
                    choose([]);
                  }
                }}
              >
                <option value="new">{tr('New headcount')}</option>
                <option value="backfill">{tr('Backfill')}</option>
              </select>
            </label>
          </div>
          {kind === 'backfill' && (
            <Field
              name="vacancy"
              defaultValue={original?.vacancy}
              label="Vacant position ID"
              pattern=".*\S.*"
            />
          )}
          <div className="workpair">
            <Field
              name="qty"
              onChange={preview}
              label="Seats needed"
              type="number"
              defaultValue={kind === 'backfill' ? 1 : original?.qty || 1}
              min={1}
              max={kind === 'backfill' ? 1 : 100}
              key={kind}
            />
            <Field
              name="due"
              onChange={preview}
              label="Required by"
              type="date"
              defaultValue={original?.due || date(14)}
              min={date()}
            />
          </div>
        </Group>
        <Group title="Project details">
          <div className="workpair">
            {kind !== 'backfill' && (
              <Choice
                label="Demand type"
                name="demandType"
                items={['Pipeline', 'Confirmed', 'Strategic', 'Internal']}
                defaultValue={original?.demandType || 'Pipeline'}
              />
            )}
            <Field
              label="Contract type"
              name="contract"
              defaultValue={original?.contract}
              required={false}
            />
            <Field
              label="Business justification"
              name="purpose"
              defaultValue={original?.purpose}
              required={project === 'N/A'}
              pattern=".*\S.*"
            />
          </div>
          <div className="workpair">
            <Field
              name="endDate"
              label="Allocation end"
              type="date"
              required={false}
              defaultValue={original?.endDate}
            />
            <Field
              name="months"
              type="number"
              min={1}
              max={120}
              label="Billable months"
              required={false}
              defaultValue={original?.months}
            />
          </div>
          <Field
            name="contractRef"
            label="Contract reference"
            required={false}
            defaultValue={original?.contractRef}
          />
          <Field
            name="backup"
            label="Fallback plan"
            required={false}
            defaultValue={original?.backup}
          />
          {(d.hm || d.access.field('rate') === 2) && (
            <>
              <Field
                label={
                  unit === 'Month' && currency === 'USD'
                    ? 'Monthly selling rate (USD, optional)'
                    : 'Selling rate'
                }
                type="number"
                name="monthly"
                defaultValue={original?.inputRate || original?.hmRate}
                step="any"
                min={1}
                required={false}
              />
              <div className="workpair">
                <Choice
                  name="currency"
                  label="Currency"
                  value={currency}
                  items={['USD', 'VND']}
                  onChange={(e) => setCurrency(e.target.value)}
                />
                <Choice
                  name="unit"
                  label="Rate unit"
                  value={unit}
                  items={['Month', 'Day']}
                  onChange={(e) => setUnit(e.target.value)}
                />
              </div>
              {currency === 'VND' && (
                <Field
                  name="fx"
                  type="number"
                  min={1}
                  label="VND per USD"
                  required={false}
                  defaultValue={original?.fx}
                />
              )}
              {unit === 'Day' && (
                <Field
                  name="daysPerMonth"
                  type="number"
                  min={1}
                  max={31}
                  label="Billable days per month"
                  defaultValue={original?.daysPerMonth || 22}
                />
              )}
              <small>
                {tr(
                  'Optional. HM can see their original rate. CPO and CEO can review the final rate.',
                )}
              </small>
            </>
          )}
        </Group>
        <Group title="Job description">
          <small>
            {tr(
              'With preferred skills, required skills count for 80% and preferred skills for 20%. Unknown levels need review.',
            )}
          </small>
          <div className="workpair">
            <Field
              label="Required skills, separated by commas"
              name="skills"
              defaultValue={original?.skills.join(', ')}
              onChange={preview}
              placeholder="React, TypeScript"
            />
            <Field
              label="Minimum skill level"
              name="minimum"
              onChange={preview}
              type="number"
              min={1}
              max={5}
              defaultValue={Object.values(original?.minimum || {})[0] || 1}
            />
          </div>
          <Field
            name="bonus"
            label="Preferred skills, separated by commas"
            onChange={preview}
            required={false}
            defaultValue={original?.bonus?.join(', ')}
          />
          {requiredSkills.length > 0 && (
            <details>
              <summary>{tr('Skill requirements')}</summary>
              {requiredSkills.map((skill, i) => (
                <div className="workpair" key={skill}>
                  <Field
                    label={skill + ' (1–5)'}
                    name={'level' + i}
                    type="number"
                    min={1}
                    max={5}
                    required={false}
                    defaultValue={original?.minimum?.[skill]}
                    onChange={preview}
                  />
                  <Field
                    label="Years of experience"
                    name={'years' + i}
                    onChange={preview}
                    type="number"
                    min={0}
                    max={60}
                    required={false}
                    defaultValue={original?.['years' + original?.skills.indexOf(skill)]}
                  />
                </div>
              ))}
            </details>
          )}
          {pool && (
            <section className="flow">
              <strong>
                {tr('Internal matches')} {pool.length}
              </strong>
              <Picks list={pool} ids={selected} set={pick} max={qty - talents.length} />
              <strong>Talent Pool ({people.length})</strong>
              <Picks list={people} ids={talents} set={choose} max={qty - selected.length} />
              {qty > selected.length + talents.length && (
                <label className="row">
                  <input
                    type="checkbox"
                    name="external"
                    checked={external}
                    onChange={(e) => requestExternal(e.target.checked)}
                  />
                  {tr('Request external recruitment')} ({qty - selected.length - talents.length})
                </label>
              )}
              <small>{tr('Unassigned seats go to TA for review.')}</small>
              <Field
                name="hmReason"
                label="Proposal rationale"
                defaultValue={original?.hmReason}
                required={
                  external &&
                  qty > selected.length + talents.length &&
                  pool.length > selected.length
                }
              />
            </section>
          )}
          <Texts data={original || {}} labels={jdLabels} />
        </Group>
      </Action>
    </div>
  );
}
export function RecruitmentPlan({ d, j }) {
  const { tr, fmt } = useLanguage(),
    [lang, set] = useState('vi');
  const plan = j.plans?.[lang],
    base = plan || j.plans?.vi || j;
  if (!d.plan || d.access.field('offer') !== 2 || j.gate !== 'Approved' || gap(j) < 1) return null;
  return (
    <details className="intakeWrap">
      <summary>{tr('Recruitment plan')}</summary>
      <Choice
        label="Plan language"
        items={j.plans?.vi ? ['vi', 'en'] : ['vi']}
        value={lang}
        onChange={(e) => set(e.target.value)}
      />
      <small>
        {j.client}
        <br />
        {tr('Seats needed')} {j.qty}{' '}
        <span className="metaValue">
          {tr('Required by')} {fmt(j.due)}
        </span>
      </small>
      <Action
        key={lang}
        label="Save plan"
        run={(v) => {
          if (v.end < v.start) throw Error('End date precedes start date.');
          if (!j.plans?.vi && lang !== 'vi') throw Error('Save the Vietnamese plan first.');
          if (
            [
              'description',
              'requirements',
              'benefits',
              'name',
              'department',
              'hr',
              'schedule',
              'location',
            ].some((k) => !v[k].trim())
          )
            throw Error('Complete the required fields.');
          d.write(
            'Save plan',
            (db) => {
              const record = db.jobs.find((x) => x.id === j.id);
              record.plans ??= {};
              const { name, description, requirements, benefits, ...shared } = v;
              shared.publicSalary = !!v.publicSalary;
              record.plans[lang] = { ...v, project: j.client };
              for (const p of Object.values(record.plans)) Object.assign(p, shared);
            },
            () => {},
          );
        }}
      >
        <Group title="Plan details">
          <Field label="Plan name" name="name" defaultValue={plan?.name || j.title} />
          <div className="workpair">
            <Field name="department" label="Department" defaultValue={base.department} />
            <Choice label="Owner" name="owner" items={[j.owner]} defaultValue={j.owner} />
          </div>
          <Field label="HR team" name="hr" defaultValue={base.hr || j.owner} />
          <div className="workpair">
            <Choice
              label="Visibility"
              name="visibility"
              items={['DRAFT', 'INTERNAL', 'PRIVATE', 'PUBLIC']}
              defaultValue={base.visibility}
            />
            <Choice
              label="Seniority"
              name="seniority"
              items={choices(d.db, 'Seniority')}
              defaultValue={base.seniority || j.grade || ''}
            />
          </div>
          <div className="workpair">
            <Field
              name="salary"
              label="Monthly salary (USD)"
              type="number"
              min={1}
              defaultValue={base.salary || j.budget || ''}
            />
            <Choice
              name="priority"
              label="Priority"
              items={priorities}
              defaultValue={base.priority || 'Medium'}
            />
          </div>
          <label className="row">
            <input
              type="checkbox"
              name="publicSalary"
              value="yes"
              defaultChecked={!!base.publicSalary}
            />
            {tr('Show salary on the listing')}
          </label>
          <Field name="schedule" label="Work schedule" defaultValue={base.schedule} />
          <Field name="location" label="Work location" defaultValue={base.location || j.city} />
          <div className="workpair">
            <Field
              label="Start date"
              name="start"
              type="date"
              defaultValue={base.start || date()}
            />
            <Field label="End date" name="end" type="date" defaultValue={base.end || j.due} />
          </div>
          <Texts
            data={plan || (lang === 'vi' ? j : {})}
            labels={{
              description: 'About the role',
              requirements: 'Requirements',
              benefits: 'Benefits',
            }}
            required
          />
          <Field label="Talent pool" name="pool" defaultValue={base.pool} required={false} />
          <Field label="Members" name="members" defaultValue={base.members} required={false} />
        </Group>
      </Action>
    </details>
  );
}
export function RecordFields({ data, labels }) {
  const { tr, fullDate } = useLanguage();
  return (
    <dl className="recordFields">
      {Object.entries(labels)
        .filter(([key]) => data[key] || data[key] === 0)
        .map(([key, label]) => (
          <React.Fragment key={key}>
            <dt>{tr(label)}</dt>
            <dd>
              {['birthday', 'available', 'retainUntil'].includes(key)
                ? fullDate(data[key])
                : ['gender', 'region', 'seniority', 'priority', 'contract'].includes(key)
                  ? tr(String(data[key]))
                  : String(data[key])}
            </dd>
          </React.Fragment>
        ))}
    </dl>
  );
}

const contacts = ['LinkedIn', 'Github', 'Facebook', 'Email', 'HR contact', 'Zalo', 'Other'];
const catalogs = {
  Project: Object.keys(managers),
  Source: sources,
  Seniority: levels,
  'Contact method': contacts,
  'Interview type': ['Technical', 'Non-technical', 'Language interview'],
  'Interview room': [],
};
export function choices(db, key) {
  return [...(catalogs[key] || []), ...(db.catalog?.[key] || [])];
}
const team = (db) => [
  ...new Set([
    ...recruiters,
    ...(db.directory || [])
      .filter(
        (person) =>
          !person.disabled &&
          (person.roles
            ? person.roles.some((r) => ['recruiter', 'ta_manager'].includes(r))
            : ['Recruiter', 'TA Manager'].includes(person.role)),
      )
      .map((person) => person.name),
  ]),
];
export function IntakeSettings({ d }) {
  const { tr } = useLanguage();
  const [category, setCategory] = useState('Source');

  if (d.live || !d.admin) return null;
  return (
    <div className="flow intakeWrap">
      <details>
        <summary>{tr('Add catalog value')}</summary>
        <Choice
          label="Catalog"
          items={Object.keys(catalogs)}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <p>{choices(d.db, category).map(tr).join(', ')}</p>
        <Action
          label="Save value"
          key={category + choices(d.db, category).length}
          run={(v) => {
            const label = v.value.trim();
            if (
              !label ||
              choices(d.db, category).some((x) => x.toLowerCase() === label.toLowerCase())
            )
              throw Error('Choose a new value.');
            d.write(
              'Save value',
              (db) => {
                db.catalog ??= {};
                db.catalog[category] ??= [];
                db.catalog[category].push(label);
              },
              () => {},
            );
          }}
        >
          <Field label="Value name" name="value" maxLength={80} />
        </Action>
      </details>
    </div>
  );
}
