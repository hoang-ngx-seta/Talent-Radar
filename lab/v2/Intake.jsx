import { ClipboardList } from 'lucide-react';
import { hybrid, localModel, fieldsByKind } from './hybrid.js';
import { normalizedRate, historyEntry } from './evaluation.js';
import { freeSources } from './seats.js';
import { flushSync } from 'react-dom';
import React, { useState } from 'react';
import demoCV from './demo-cv.txt?url';
import demoJD from './demo-jd.txt?url';
import { useLanguage } from './i18n.js';
import { FitScore } from './CandidateReview.jsx';
import { parseResume, resumeText } from './insights.js';
import { date, gap, samePerson, split } from './model.js';
import { Action, Field } from './Planning.jsx';
import { matches } from './workflow.js';
import { applyMove } from './model.js';
import {afterMonths} from './profilePolicy.js';
import {identityCheck,resolveIdentity} from './identityReview.js';
import {hiringBlocked} from './requestControls.js';
import { candidateSources, duplicateOf, recordPay, rescoreJob, roundNames, scoreFit } from './candidateFlow.js';

import { regions } from './locations.js';
export { regions };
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
function Choice({ db, category, label, name, items, optional = false, ...props }) {
  if(category && props.defaultValue && !items.includes(props.defaultValue)) items=[...items,props.defaultValue];
  const { tr, lang } = useLanguage();
  return (
    <label>
      {tr(label)}
      <select name={name} required={!optional} {...props}>
        {(optional || props.defaultValue === '') && <option value="">—</option>}
        {items.map((k) => (
          <option key={k} value={k}>
            {db && settings(db,category,k)[lang] || tr(k)}
          </option>
        ))}
      </select>
    </label>
  );
}
function City({ work = false, initial = '', db = {} }) {
  const { tr } = useLanguage(),
    [city, set] = useState(initial);
  return (
    <div className="workpair">
      <Choice
        name="city" db={db} category="Work location"
        label={work ? 'Work location' : 'Province or city'}
        items={[...new Set([...choices(db,'Work location'),initial].filter(Boolean))]}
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
          <Choice db={db} category="Contact method" label="Contact method" name="method" items={choices(db, 'Contact method')} />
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
const aiFields = fieldsByKind.cv;
// Add a candidate: source and consent first, then the CV the AI reads, then what the CV
// cannot say, then optional JDs scored by the AI. No JD keeps the person in Talent Pool.
export function Applicant({ d, targets, onEdit }) {
  const { tr, lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en),
    [part, selectPart] = useState(0),
    [file, pick] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [source, setSource] = useState(''),
    [consent, grant] = useState(false),
    [unsure, flag] = useState([]),
    [duplicate, warn] = useState(null),
    [draft, setDraft] = useState({}),
    [jobs, setJobs] = useState(() => (targets.some((j) => j.id === d.route.id) ? [d.route.id] : []));
  const form = React.useRef();
  const tabId = React.useId();
  const canMove = !d.recruitmentOnly && d.allowed('mobility') && d.access.can('manage');
  const internal = canMove && source === 'Internal',
    open = internal || consent,
    // Without a JD, a new or internal person still becomes a working candidate; only the two
    // storage sources keep the profile aside.
    stored = !jobs.length && ['Talent Pool', 'Contacted'].includes(source);
  const tabs = [
    t('Nguồn & đồng ý', 'Source & consent'),
    t('CV', 'CV'),
    t('Thông tin bổ sung', 'Additional details'),
    t('Gắn JD', 'Attach JD'),
  ];
  const snapshot = () => {
    const v = Object.fromEntries(new FormData(form.current));
    return { ...v, skills: split(v.skills || ''), cvText: file?.text };
  };
  // Only approved positions can take an application.
  const scored = (consent ? targets : [])
    .filter((j) => j.gate === 'Approved' && !hiringBlocked(j))
    .map((j) => ({ j, fit: scoreFit({ ...draft,consent:'Granted' }, j) }))
    .sort((a, b) => b.fit.score - a.fit.score);
  // Kept while ticking, so rows do not move under the pointer.
  const suggested = scored
    .filter((x) => x.fit.score > 0)
    .slice(0, 3)
    .map((x) => x.j.id);
  async function read(f) {
    if (file)
      for (const key of aiFields) {
        const el = form.current.elements.namedItem(key);
        if (el && el.value === el.dataset.imported) {
          el.value = '';
          delete el.dataset.imported;
        }
      }
    pick(null);
    fail('');
    flag([]);
    warn(null);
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
      if (!raw && /\.(png|jpe?g)$/i.test(f.name)) {
        try {
          const result=await localModel({kind:'cv',fields:['text'],text:'',image:data.split(',')[1]});
          if (typeof result.text==='string') raw=result.text;
        } catch { /* retain the file for manual entry */ }
      }
      const missing = [];
      let parsing;
      if (!raw.trim()) fail('Attachment retained. Enter the fields manually.');
      else {
        const rules=parseResume(raw);
        const {values,...meta}=await hybrid('cv',raw,rules);
        const fields=normalizeFields(d.db,values);
        parsing=meta;
        for (const key of aiFields) {
          const el = form.current.elements.namedItem(key),
            value = fields[key];
          if (!el) continue;
          if (value && (!el.value || el.value === el.dataset.imported)) {
            el.value = key === 'birthday' ? normalizeDate(value) : value;
            el.dataset.imported = el.value;
          }
          if (!el.value) missing.push(key);
        }
      }
      flag(missing);
      pick({ name: f.name, data, text: raw, parsing });
      check();
    } catch {
      fail('Could not read the file.');
    } finally {
      wait(false);
    }
  }
  const check = () => {
    const v = snapshot();
    warn(d.checkIdentity?d.checkIdentity(v):duplicateOf(d.db,v)||null);
    setDraft(v);
  };
  if(internal) return <Action label="Internal mobility" run={v=>d.write('Internal mobility',db=>{
    if (!canMove) throw Error('Access denied.');
    applyMove(db,v.job,v.pid,v.note);
  })}>
    <label>Employee ID<select required name="pid" defaultValue=""><option disabled value="">—</option>{d.db.people.filter(p=>!p.inactive).map(p=><option key={p.id} value={p.id}>{p.name} · {p.id}</option>)}</select></label>
    <label>{tr('Position')}<select required name="job" defaultValue={jobs[0]||''}><option disabled value="">—</option>{targets.filter(j=>j.gate==='Approved').map(j=><option key={j.id} value={j.id}>{j.title} · {j.client}</option>)}</select></label>
    <Field name="note" label="Reason"/>
    <button type="button" onClick={()=>setSource('')}>{tr('Previous')}</button>
  </Action>;
  const ai = (name) => (unsure.includes(name) ? 'aiUnsure' : undefined);
  return (
    <div
      className="intakeWrap applicantBuilder"
      onChangeCapture={onEdit}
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
            {/* While the next step is locked, say what is still missing. */}
            {!message && part === 0 && (!source || !open) && (
              <span className="stepNeed">
                {!source
                  ? tr('Choose where the candidate comes from.')
                  : tr('Tick the consent box to continue.')}
              </span>
            )}
            {!message && part === 3 && duplicate && (
              <span className="stepNeed">{tr('This candidate is already in the list.')}</span>
            )}
            {part > 0 && (
              <button type="button" onClick={() => selectPart(part - 1)}>
                {tr('Previous')}
              </button>
            )}
            {part < 3 ? (
              <button
                type="button"
                className="primary"
                key="next"
                disabled={part === 0 && (!source || !open)}
                onClick={() => {
                  check();
                  selectPart(part + 1);
                }}
              >
                {tr('Next')}
              </button>
            ) : (
              <button type="submit" className="primary" key="save" disabled={locked || !!duplicate}>
                {tr(stored ? 'Save to Talent Pool' : jobs.length ? 'Add to pipeline' : 'Save candidate')}
              </button>
            )}
          </footer>
        )}
        formRef={form}
        disabled={busy}
        label="Add to pipeline"
        run={(v, fd) => {
          const back = (i, message) => {
            selectPart(i);
            throw Error(message);
          };
          if (!source || source === 'Internal') back(0, 'Choose a source.');
          if (!open) back(0, 'Consent required before uploading a CV.');
          if (!file) back(1, 'Attach a CV before saving.');
          if (!v.name.trim()) back(1, 'Enter a name and position.');
          if (!v.email && !v.phone.trim()) back(1, 'Enter email or phone.');
          if (
            v.phone &&
            (!/^\+?[\d .()-]+$/.test(v.phone) || !/^\d{7,15}$/.test(v.phone.replace(/\D/g, '')))
          )
            back(1, 'Invalid phone number.');
          if (duplicateOf(d.db, v)) back(1, 'Application already exists.');
          const person = crypto.randomUUID(),
            contacts = fd.getAll('method').map((method, i) => ({ method, value: fd.getAll('detail')[i] }));
          delete v.method;
          delete v.detail;
          const base = {
            ...v,
            person,
            contacts,
            region: regions[v.city],
            cv: { name: file.name, data: file.data, parsing:file.parsing },
            cvText: file.text,
            name: v.name.trim(),
            skills: split(v.skills),
            origin: source,
            source: v.channel || source,
            createdBy:d.access.identity,
            sourcedAt:date(),
            finder:v.finder || d.access.user?.name || (d.access.identity==='recruiter'?'Linh Pham':d.role),
            rating: null,
            applied: date(),
            since: date(),
            notes: [],
            consent: 'Granted',
            rights:{application:true, future:fd.has('future'),contact:fd.has('contact'),share:fd.has('share')},
            retainUntil:v.retainUntil || afterMonths(date(),d.db.profilePolicy?.months??24),
            consentLog: {
              source: internal ? 'Internal staff' : 'Recorded by recruiter',
              at: new Date().toISOString(),
              policy: 'Demo v1',
            },
          };
          const ids = [];
          d.write(
            !stored
              ? 'Application received'
              : source === 'Contacted'
                ? 'Kept as contacted'
                : 'Kept in Talent Pool',
            (db) => {
              if(identityCheck(db,d.candidates,base)) throw Error('Application already exists.');
              if(stored && !(source==='Talent Pool'?base.rights.future:base.rights.contact)) throw Error('Consent required for this purpose.');
              if(base.email && db.people.some(p=>!p.inactive && p.email?.trim().toLowerCase()===base.email.trim().toLowerCase())) throw Error('Choose an employee.');
              if (!stored && !jobs.length) {
                const id = crypto.randomUUID();
                ids.push(id);
                db.candidates.push({
                  ...base,
                  id,
                  stage: 'Attached',
                  owner: d.access.user?.name || d.role,
                  events: ['Application received'],
                });
                return;
              }
              if (!jobs.length) {
                const id = crypto.randomUUID();
                ids.push(id);
                db.candidates.push({
                  ...base,
                  id,
                  pool: true,
                  events: [source === 'Contacted' ? 'Kept as contacted' : 'Kept in Talent Pool'],
                });
                return;
              }
              for (const jid of jobs) {
                const j = db.jobs.find((x) => x.id === jid && x.gate==='Approved' && gap(x)>0),
                  id = crypto.randomUUID();
                if(!j) throw Error('Choose a position.');
                ids.push(id);
                db.candidates.push({
                  ...structuredClone(base),
                  id,
                  job: jid,
                  position: j.title,
                  owner: j.owner,
                  seat: j.sources ? freeSources(j, 'open')[0] : undefined,
                  stage: 'Attached',
                  fit: scoreFit(base, j),
                  events: ['Application received'],
                });
                recordPay(db, db.candidates.at(-1), j, String(base.expected || '').replace(/[^\d.]/g, ''), 'screening', d.access.user?.name || d.role);
              }
            },
            () =>
              !stored
                ? d.nav('candidates', { modal: 'candidate', id: ids[0] })
                : d.nav('talent', {
                    group: source === 'Contacted' ? 'contacted' : null,
                    modal: 'candidate',
                    id: ids[0],
                  }),
          );
        }}
      >
        <div className="requestTabs" role="tablist" aria-label={tr('Add candidate')}>
          {tabs.map((label, i) => (
            <button
              type="button"
              key={i}
              role="tab"
              id={tabId + '-tab-' + i}
              aria-controls={tabId + '-panel-' + i}
              aria-selected={part === i}
              tabIndex={part === i ? 0 : -1}
              onKeyDown={(e) => {
                const enabled = [...e.currentTarget.parentElement.querySelectorAll('[role="tab"]')].filter(button => !button.disabled);
                const n = enabled.length;
                const target = { Home: 0, End: n - 1, ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n }[e.key];
                if (target === undefined) return;
                e.preventDefault();
                enabled[target].focus();
                enabled[target].click();
              }}
              disabled={i > 0 && (!source || !open)}
              onClick={() => {
                check();
                selectPart(i);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="jdBody">
          <section role="tabpanel" id={tabId + '-panel-0'} aria-labelledby={tabId + '-tab-0'} data-part="0" hidden={part !== 0} className="addSource">
            <Group title={t('Nguồn ứng viên', 'Candidate source')}>
              <div className="sourcePick" role="radiogroup" aria-label={t('Nguồn ứng viên', 'Candidate source')}>
                {candidateSources.filter(k => k !== 'Internal' || canMove).map((k) => (
                  <label key={k} className={source === k ? 'on' : ''}>
                    <input
                      type="radio"
                      name="sourceKind"
                      value={k}
                      checked={source === k}
                      onChange={() => setSource(k)}
                    />
                    {tr(k)}
                  </label>
                ))}
              </div>
              <Choice db={d.db} category="Source" label="Source" name="channel" items={choices(d.db, 'Source')} optional />
            </Group>
            <Group title={t('Đồng ý xử lý dữ liệu', 'Data consent')}>
              {internal ? (
                <p className="notice">{t('Nhân sự nội bộ, không cần xin đồng ý.', 'Internal staff, no consent needed.')}</p>
              ) : (
                <label className="row consentBox">
                  <input type="checkbox" checked={consent} onChange={(e) => grant(e.target.checked)} />
                  {t(
                    'Ứng viên đã đồng ý cho lưu và xử lý hồ sơ',
                    'The candidate agreed to have their profile stored and processed',
                  )}
                </label>
              )}
              {!internal && <>
                <label><input type="checkbox" name="future" required={source==='Talent Pool'}/>{t('Đồng ý xét cơ hội tương lai','Future opportunities')}</label>
                <label><input type="checkbox" name="contact" required={source==='Contacted'}/>{t('Đồng ý liên hệ lại','Future contact')}</label>
                <label><input type="checkbox" name="share"/>{t('Đồng ý chia sẻ với khách','Client sharing')}</label>
              </>}
              {!internal && (
                <Field
                  name="retainUntil"
                  type="date"
                  min={date()}
                  label="Retention deadline"
                  required={false}
                  key={source} defaultValue={afterMonths(date(),d.db.profilePolicy?.months??24)}
                />
              )}
            </Group>
          </section>
          <section role="tabpanel" id={tabId + '-panel-1'} aria-label={t('CV và thông tin liên hệ', 'CV and contact details')} data-part="1" hidden={part !== 1}>
            <Group title="Candidate CV">
              <a href={demoCV} download="demo-cv.txt">
                {tr('Download sample CV')}
              </a>
              <input
                aria-label="CV"
                type="file"
                accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg"
                disabled={busy || !open}
                onChange={(e) => read(e.target.files[0])}
              />
              {busy && <p className="notice">{t('Đang đọc CV…', 'Reading CV…')}</p>}
              {error && <p role="alert">{tr(error)}</p>}
              {file?.parsing && <ParseStatus meta={file.parsing} t={t}/>}
              {file?.text && <details>
                <summary>{t('Đối chiếu văn bản CV','Review CV text')}</summary>
                <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:240,overflow:'auto'}}>{file.text}</pre>
              </details>}
              {unsure.length > 0 && (
                <p className="notice aiLegend">
                  {t('Kiểm tra và bổ sung các ô màu vàng.', 'Review and fill in highlighted fields.')}
                </p>
              )}
              <div className="workpair">
                <Field name="name" label="Candidate name" className={ai('name')} onBlur={check} />
                <Field name="position" places={choices(d.db,'Job title')} label="Applied position" required={false} />
              </div>
              <div className="workpair">
                <Field label="Email" name="email" type="email" required={false} onBlur={check} className={ai('email')} />
                <Field label="Phone" name="phone" type="tel" required={false} onBlur={check} className={ai('phone')} />
              </div>
              {!duplicate && draft.name?.trim() && d.candidates.some(c=>c.name?.trim().toLowerCase()===draft.name.trim().toLowerCase()) &&
                <p role="status">{t('Trùng tên. Kiểm tra thông tin liên hệ trước khi lưu.','Same name. Check the contact details before saving.')}</p>}
              {duplicate?.employee && (canMove
                ? <button type="button" onClick={()=>setSource('Internal')}>{t('Nhân viên đang làm việc. Chuyển sang điều chuyển nội bộ','Active employee. Open internal mobility')}</button>
                : <p role="alert">{t('Email này đã được sử dụng. Kiểm tra lại thông tin liên hệ.', 'This email is already in use. Check the contact details.')}</p>)}
              {duplicate?.conflict && <div role="alert">
                <p>{t('Thông tin liên hệ khớp nhiều người. Cần TAM xác minh.','Contact details match multiple people. TA manager review required.')}</p>
                {duplicate.matches.map(x=><p key={x.id}>{x.name} — {x.fields.join(', ')}</p>)}
                <button type="button" onClick={()=>{const v=snapshot();d.write('Identity review',db=>resolveIdentity(db,d.access,{
                  id:crypto.randomUUID(),action:'submit',email:v.email,phone:v.phone
                }),d.close)}}>{t('Gửi TAM xác minh','Request identity review')}</button>
              </div>}
              {duplicate && !duplicate.employee && !duplicate.conflict && (
                <div role="alert" className="dupe">
                  {t('Đã có hồ sơ trùng email hoặc số điện thoại.', 'A profile with this email or phone already exists.')}{' '}
                  {duplicate.id && <button
                    type="button"
                    className="link"
                    onClick={() => d.nav('candidates', { modal: 'candidate', id: duplicate.id })}
                  >
                    {t('Mở hồ sơ cũ', 'Open existing profile')}
                  </button>}
                  {duplicate.id && file && open && !d.live && <button type="button" onClick={()=>d.write('CV version',db=>{
                    const match=identityCheck(db,d.candidates,snapshot());
                    if(match?.id!==duplicate.id || match.conflict)throw Error('Access denied.');
                    const row=db.candidates.find(x=>x.id===duplicate.id);
                    if(!row || row.consent!=='Granted' || row.blacklist || row.erased || (row.retainUntil && row.retainUntil<date())) throw Error('Access denied.');
                    if([row.cv,...(row.cvVersions||[])].some(v=>v?.data===file.data)) throw Error('Application already exists.');
                    (row.cvVersions??=[]).push({name:file.name,data:file.data,by:d.access.identity,at:date()});
                  },()=>d.nav('candidates',{modal:'candidate',id:duplicate.id}))}>
                    {t('Chỉ thêm phiên bản CV','Add CV version only')}
                  </button>}
                </div>
              )}
              <div className="workpair">
                <Choice db={d.db} category="Seniority" name="seniority" label="Seniority" items={choices(d.db, 'Seniority')} optional className={ai('seniority')} onChange={check} />
                <Field name="years" label="Years of experience" type="number" min={0} step="any" required={false} className={ai('years')} onBlur={check} />
              </div>
              <Field name="skills" places={choices(d.db,'Skill')} label="Skills, separated by commas" required={false} className={ai('skills')} onBlur={check} />
              <div className="workpair">
                <Field name="languages" places={choices(d.db,'Language')} label="Languages" required={false} className={ai('languages')} onBlur={check} />
                <Field label="Date of birth" name="birthday" type="date" max={date()} required={false} className={ai('birthday')} />
              </div>
              <City db={d.db} />
              <Contacts db={d.db} />
            </Group>
          </section>
          <section role="tabpanel" id={tabId + '-panel-2'} aria-labelledby={tabId + '-tab-2'} data-part="2" hidden={part !== 2}>
            <Group title={t('Thông tin CV không có', 'Details the CV does not cover')}>
              <div className="workpair">
                <Field label="Expected salary" name="expected" required={false} onBlur={check} />
                <Field label="Available from" name="available" type="date" required={false} onBlur={check} />
              </div>
              <div className="workpair">
                <Field label="Referred by" name="referrer" required={false} />
                <Choice label="Sourced by" name="finder" items={team(d.db)} optional />
              </div>
              <Texts data={{}} labels={{ extraNote: 'Additional notes' }} />
            </Group>
          </section>
          <section role="tabpanel" id={tabId + '-panel-3'} aria-labelledby={tabId + '-tab-3'} data-part="3" hidden={part !== 3}>
            <Group title={t('Gắn JD (không bắt buộc)', 'Attach JD (optional)')}>
              {jobs.length>0 && <p role="status">{t('Số vị trí đã chọn','Selected positions')} · {jobs.length}</p>}
              {!jobs.length && (
                <p className="notice">
                  {stored
                    ? t('Chưa chọn JD. Hồ sơ sẽ được lưu lại, chưa vào quy trình tuyển.', 'No JD chosen. The profile is kept aside and does not enter the pipeline.')
                    : t('Chưa chọn JD cũng được. JD chỉ bắt buộc khi sang bước Offer.', 'A JD is optional. It is only required at the offer step.')}
                </p>
              )}
              <table className="jdPick">
                <thead>
                  <tr>
                    <th aria-label={t('Chọn', 'Pick')} />
                    <th>{t('Vị trí', 'Position')}</th>
                    <th>{t('Dự án', 'Project')}</th>
                    <th>{t('Điểm phù hợp', 'Match score')}</th>
                    <th>{t('Ghi chú', 'Note')}</th>
                  </tr>
                </thead>
                <tbody>
                  {scored.map(({ j, fit }) => (
                    <tr key={j.id} className={suggested.includes(j.id) ? 'suggested' : undefined}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={j.title + ' ' + j.client}
                          checked={jobs.includes(j.id)}
                          onChange={(e) =>
                            setJobs(e.target.checked ? [...jobs,j.id] : jobs.filter(id=>id!==j.id))
                          }
                        />
                      </td>
                      <td>{j.title}</td>
                      <td>{j.client}</td>
                      <td className="nowrap">
                        <FitScore fit={fit} />
                      </td>
                      <td className="nowrap">
                        {suggested.includes(j.id) ? (
                          <span className="tag approved">{t('Gợi ý', 'Suggested')}</span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
      description: 'about|about the role|job description|overview|giới thiệu vị trí|mô tả công việc|mô tả',
      responsibilities: 'responsibilities|key responsibilities|trách nhiệm|nhiệm vụ',
      requirements: 'requirements|yêu cầu công việc|yêu cầu',
      preferred: 'nice to have|nice-to-have|điểm cộng|ưu tiên',
      benefits: 'benefits|lợi ích|phúc lợi|quyền lợi',
      contract: 'contract|loại hợp đồng',
    };
  let current = '';
  for (const line of text.split(/\r?\n/)) {
    const key = Object.keys(keys).find((k) =>
      new RegExp(`^(${keys[k]})\\s*([:：]|$)`, 'i').test(line.trim().replace(/^#+\s*/,'')),
    );
    if (key) {
      current = key;
      fields[key] = /[:：]/.test(line) ? line.slice(line.search(/[:：]/) + 1).trim() : '';
    } else if (current in jdLabels) fields[current] = (fields[current] + '\n' + line).trim();
  }
  if (!Object.keys(fields).length) fields.description = text.trim();
  return fields;
}
export function Picks({ list, ids, set, max }) {
  const { tr, fmt, lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en);
  if (!list.length) return <p className="notice">{tr('No matches')}</p>;
  return (
    <table className="fitTable pickTable">
      <thead>
        <tr>
          <th aria-label={t('Chọn', 'Pick')} />
          <th>{t('Tên', 'Name')}</th>
          <th>{t('Kỹ năng', 'Skills')}</th>
          <th>{t('Điểm', 'Score')}</th>
          <th>{t('Sẵn sàng từ', 'Available from')}</th>
        </tr>
      </thead>
      <tbody>
        {list.map((x) => (
          <tr key={x.id}>
            <td>
              <input
                type="checkbox"
                aria-label={x.name}
                checked={ids.includes(x.id)}
                disabled={!ids.includes(x.id) && ids.length >= max}
                onChange={(e) =>
                  set(e.target.checked ? [...ids, x.id] : ids.filter((id) => id !== x.id))
                }
              />
            </td>
            <td>{x.name}</td>
            <td>{x.skills.join(', ')}</td>
            <td className="nowrap">
              {x.fit
                ? x.fit.verify.length
                  ? tr('Verify level') + ' ' + x.fit.verify.join(', ')
                  : x.fit.score + '%'
                : '—'}
            </td>
            <td className="nowrap">{x.free ? fmt(x.free) : tr('Confirm availability')}</td>
          </tr>
        ))}
      </tbody>
    </table>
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
      ...d.jobs.flatMap((j) => [j.project, j.client]).filter(x=>x && !settings(d.db,'Project',x).disabled),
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
      const text = await resumeText(f,'jd');
      if (!text.trim()) throw Error('Parsing unavailable. Enter details manually or use TXT.');
      const fields = normalizeFields(d.db,(await hybrid('jd',text,readJD(text))).values);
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
        label="Send to TA Manager"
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
                rounds: roundNames(v.roundCount),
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
                rescoreJob(n, row.id);
              } else n.jobs.push(payload);
            },
            () => d.nav('demand', { modal: 'job', id: original?.id || id }),
          );
        }}
      >
        <Group title="Hiring request">
          {proxy && (
            <label>
              {tr('Requesting hiring manager')}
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
          <City db={d.db} work initial={original?.city} />
          <div className="workpair">
            <Choice
              name="priority"
              label="Priority"
              db={d.db} category="Priority" items={choices(d.db,'Priority')}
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
              label="People needed"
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
          <label>
            {tr('Interview rounds')}
            <select name="roundCount" defaultValue={original?.rounds?.length || 1}>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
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
                    ? 'Client rate (USD/month, optional)'
                    : 'Client rate'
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
                  defaultValue={original?.fx ?? d.db.rules?.fx ?? ''}
                />
              )}
              {unit === 'Day' && <input type="hidden" name="daysPerMonth" value={original?.daysPerMonth || d.db.rules?.days || 22} />}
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
              <small>{tr('Unassigned positions go to TA for review.')}</small>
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
  const { tr, lang: locale } = useLanguage(),
    [lang, set] = useState('vi');
  const plan = j.plans?.[lang],
    base = plan || j.plans?.vi || j;

  return (
    <details className="intakeWrap">
      <summary><ClipboardList size={18}/>{locale === 'vi' ? 'Soạn tin tuyển dụng' : tr('Recruitment plan')}</summary>
      <Choice
        label="Plan language"
        items={j.plans?.vi ? ['vi', 'en'] : ['vi']}
        value={lang}
        onChange={(e) => set(e.target.value)}
      />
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
              db={d.db} category="Seniority" items={choices(d.db, 'Seniority')}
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
              db={d.db} category="Priority" items={choices(d.db,'Priority')}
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
          <Choice name="location" label="Work location"
            items={[...new Set([...choices(d.db,'Work location'), base.location, j.city].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'))}
            defaultValue={base.location || j.city || ''} />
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
  'Work location': Object.keys(regions),
  Project: Object.keys(managers),
  Source: sources,
  Priority: priorities,
  Seniority: levels,
  'Contact method': contacts,
  'Interview type': ['Technical', 'Non-technical', 'Language interview'],
  'Interview room': [],
  Skill: [],
  Language: [],
  'Contract type': ['Full-time', 'Part-time', 'Contract', 'Internship'],
  'Job title': [],
};
export function ParseStatus({ meta, t }) {
  const ai = Object.entries(meta.sources)
    .filter(([, v]) => v === 'AI')
    .map(([k]) => k);
  return (
    <small role="status">
      {meta.template ? t('Theo mẫu', 'Template') : t('Ngoài mẫu', 'Other format')} ·{' '}
      {ai.length
        ? 'AI (' + ai.join(', ') + ')'
        : meta.unavailable
          ? t(
              'AI chưa khả dụng, kiểm tra kết quả đọc tự động',
              'AI unavailable, review extracted values',
            )
          : t('Kiểm tra lại trước khi lưu', 'Review before saving')}
    </small>
  );
}
export const settings = (db, key, value) =>
  db.catalog?.metadata?.[JSON.stringify([key, value])] || {};
export function choices(db, key) {
  return [...new Set([...(catalogs[key] || []), ...(db.catalog?.[key] || [])])]
    .filter((v) => !settings(db, key, v).disabled)
    .sort((a, b) => (settings(db, key, a).order ?? 999) - (settings(db, key, b).order ?? 999));
}
export function normalizeFields(db, fields) {
  const result = { ...fields };
  for (const [field, key] of Object.entries({
    client: 'Project',
    title: 'Job title',
    grade: 'Seniority',
    seniority: 'Seniority',
    skills: 'Skill',
    languages: 'Language',
    contract: 'Contract type',
  })) {
    if (!fields[field]) continue;
    const options = choices(db, key);
    const normalize = (value) =>
      options.find((v) => {
        const m = settings(db, key, v);
        return [v, m.vi, m.en, ...(m.aliases || [])].some(
          (s) => s && s.toLowerCase() === value.trim().toLowerCase(),
        );
      }) || value.trim();
    result[field] = ['skills', 'languages'].includes(field)
      ? [...new Set(fields[field].split(',').map(normalize))].join(', ')
      : normalize(fields[field]);
  }
  return result;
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
  const { lang } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const [editing, setEditing] = useState(null);

  if (d.live || !d.admin) return null;
  const own = d.db.catalog?.[category] || [];
  const change = (msg, run) => d.write(msg, run, () => {});
  return (
    <div className="flow intakeWrap">
      <Choice
        label="Catalog"
        items={Object.keys(catalogs)}
        value={category}
        onChange={(e) => {
          setCategory(e.target.value);
          setEditing(null);
        }}
      />
      {editing && (
        <Action
          key={category + editing}
          label="Save"
          run={(v) =>
            change('Save value', (db) => {
              db.catalog ??= {};
              db.catalog.metadata ??= {};
              const aliases = split(v.aliases);
              const names = [editing, v.vi.trim(), v.en.trim(), ...aliases]
                .filter(Boolean)
                .map((x) => x.toLowerCase());
              for (const other of [...catalogs[category], ...(db.catalog[category] || [])]) {
                if (other === editing) continue;
                const m = settings(db, category, other);
                if (
                  [other, m.vi, m.en, ...(m.aliases || [])].some(
                    (x) => x && names.includes(x.toLowerCase()),
                  )
                )
                  throw Error('Choose a new value.');
              }
              const key = JSON.stringify([category, editing]);
              const value = {
                aliases,
                vi: v.vi.trim(),
                en: v.en.trim(),
                disabled: !!v.disabled,
                order: v.order === '' ? 999 : Number(v.order),
              };
              (db.catalog.history ??= []).push({
                key,
                at: new Date().toISOString(),
                by: d.access.identity,
                previous: db.catalog.metadata[key],
                value,
              });
              db.catalog.metadata[key] = value;
            })
          }
        >
          <strong>{editing}</strong>
          {['vi', 'en', 'aliases', 'order'].map((k, i) => (
            <Field
              key={k}
              name={k}
              required={false}
              label={
                [
                  'Tiếng Việt',
                  'English',
                  t('Tên khác, cách nhau bằng dấu phẩy', 'Aliases, comma separated'),
                  t('Thứ tự', 'Order'),
                ][i]
              }
              type={k === 'order' ? 'number' : 'text'}
              defaultValue={settings(d.db, category, editing)[k] ?? ''}
            />
          ))}
          <label>
            <input
              type="checkbox"
              name="disabled"
              defaultChecked={settings(d.db, category, editing).disabled}
            />
            {t('Ngừng sử dụng', 'Inactive')}
          </label>
          <button type="button" onClick={() => setEditing(null)}>
            {tr('Cancel')}
          </button>
        </Action>
      )}
      <details>
        <summary>{t('Lịch sử danh mục', 'Catalogue history')}</summary>
        {(d.db.catalog?.history || [])
          .filter((h) => (h.category || JSON.parse(h.key)[0]) === category)
          .slice()
          .reverse()
          .map((h, i) => (
            <p key={i}>
              {new Date(h.at).toLocaleString(lang)} · {h.by} ·{' '}
              {h.key ? JSON.parse(h.key)[1] : h.value}
              {h.key &&
                ' · ' +
                  [
                    h.value.vi,
                    h.value.en,
                    ...h.value.aliases,
                    h.value.disabled ? t('Ngừng sử dụng', 'Inactive') : t('Đang dùng', 'Active'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
            </p>
          ))}
      </details>
      <table className="dataTable catalogTable">
        <thead>
          <tr>
            <th>{tr('Value name')}</th>
            <th>{tr('Kind')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {[...catalogs[category], ...own].map((x) => {
            const meta = settings(d.db, category, x);
            return (
              <tr key={x}>
                <td>
                  {meta[lang] || tr(x)}{' '}
                  {meta.disabled && <small>({t('Ngừng sử dụng', 'Inactive')})</small>}
                </td>
                <td>{tr(own.includes(x) ? 'Added' : 'Built in')}</td>
                <td>
                  <button type="button" onClick={() => setEditing(x)}>
                    {tr('Edit')}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <details>
        <summary>{tr('Add catalog value')}</summary>
        <Action
          label="Save value"
          key={category + choices(d.db, category).length}
          run={(v) => {
            const label = v.value.trim();
            if (
              !label ||
              [...catalogs[category], ...own].some((x) => {
                const m = settings(d.db, category, x);
                return [x, m.vi, m.en, ...(m.aliases || [])].some(
                  (n) => n && n.toLowerCase() === label.toLowerCase(),
                );
              })
            )
              throw Error('Choose a new value.');
            d.write(
              'Save value',
              (db) => {
                db.catalog ??= {};
                db.catalog[category] ??= [];
                db.catalog[category].push(label);
                (db.catalog.history ??= []).push({
                  category,
                  value: label,
                  by: d.access.identity,
                  at: new Date().toISOString(),
                });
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
