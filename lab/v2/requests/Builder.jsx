import { interviewName } from '../roundCredit.js';
import { ask } from '../Confirm.jsx';
import { flushSync } from 'react-dom';
import React, { useState, useRef, useEffect } from 'react';
import { Plus, Copy, Trash2, ArrowRight, X } from 'lucide-react';
import { useLanguage } from '../i18n.js';
import { date, split } from '../model.js';
import { choices, settings, managers, jdLabels } from '../Intake.jsx';
import { initialValues, saveIntake } from './submission.js';
import { internalProfiles } from '../internalMatch.js';
import { UploadJD, criteria } from './IntakePanel.jsx';
import { Shortlist, profiles as legacyProfiles } from './Shortlist.jsx';
import { term, MD_PER_MM } from './matching.js';
import './builder.css';
const uid = () => crypto.randomUUID();
const projectDefaults = ['client', 'am', 'projectStart', 'projectEnd', 'hmId'];
const historyFields = ['domain','similarProjects','recencyMonths'];
function profiles(d, v) {
  const job = { ...criteria(v), domain:v.domain, similarProjects:v.similarProjects,
    recencyMonths:v.recencyMonths };
  const staff = new Map(internalProfiles(d.db,job).map(p=>[p.id,p]));
  const rows = legacyProfiles(d,v);
  return rows.map(row => {
    if (!row.internal) return row;
    const p = staff.get(row.p.id);
    if (!p) return { ...row, ready:false };
    return { ...row, p, fit:p.fit, ready:p.match.band==='ready', free:p.free };
  }).sort((a,b)=> b.fit.score-a.fit.score || Number(b.ready)-Number(a.ready));
}
const matchFields = [
  ...historyFields,
  'title',
  'skills',
  'bonus',
  'levels',
  'experience',
  'grade',
  'qty','requiredPct','staffing','minPeople',
  'city',
  'client',
  'projectStart',
  'projectEnd',
  'due',
  'endDate',
  'kind',
  'pending',
];
const copyable = [
  'rounds',
  'title',
  'client',
  'city',
  'contract',
  'contractRef',
  'grade',
  'skills',
  'bonus',
  'qty','requiredPct','staffing','minPeople',
  'purpose',
  'priority',
  'am',
  'minimum',
  'bonusCriteria',
  'attachment',
  ...Object.keys(jdLabels),
];
function blank(d, template) {
  const data = template
    ? Object.fromEntries(copyable.filter((k) => template[k] != null).map((k) => [k, template[k]]))
    : {};
  if (template) template.skills.forEach((_, i) => (data['years' + i] = template['years' + i]));
  return initialValues(d, {
    id: uid(),
    gate: 'Hiring Manager',
    title: '',
    city: '',
    client: '',
    due: date(14),
    qty: 1, requiredPct:100, staffing:'',
    demandType: 'Pipeline',
    skills: [],
    hmId: 'hiring_manager',
    rounds: ['Technical','Customer'],
    ...data,
  });
}
function change(v, o) {
  const next = { ...v, ...o };
  for (const [parent, child] of [
    ['projectStart', 'due'],
    ['projectEnd', 'endDate'],
    ['due', 'billingStart'],
    ['endDate', 'billingEnd'],
  ]) {
    if (
      (parent !== 'projectStart' || next.projectStart) &&
      next[parent] !== v[parent] &&
      !(child in o) &&
      (!v[child] ||
        v[child] === v[parent] ||
        (parent === 'projectStart' && next.projectStart && !v.projectStart && v.due === date(14)))
    )
      next[child] = parent === 'projectStart' && next[parent] < date() ? v.due : next[parent];
  }
  if (Object.hasOwn(o,'client') && o.client !== v.client && v.client)
    Object.assign(next, { contractRef: '', billingStart: '', billingEnd: '', months: '', inputRate:'',project:'' });
  if (o.client === 'N/A' && v.client !== 'N/A')
    Object.assign(next, {
      projectStart: '',
      projectEnd: '',
      am: '',
      contractRef: '',
      billingStart: '',
      billingEnd: '',
      months: '',
    });
  if (matchFields.some((key) => next[key] !== v[key])) next.matchesConfirmed = false;
  return next;
}
function dates(v) {
  const billingStart = v.billingStart || v.due,
    billingEnd = v.billingEnd || v.endDate;
  return {
    billingStart,
    billingEnd,
    months: term(billingStart, billingEnd) ?? (v.months || ''),
    allocationMonths: term(v.due, v.endDate) ?? '',
  };
}
function ids(v) {
  return [...v.hmInternal.map((id) => 'i' + id), ...v.hmTalent.map((id) => 't' + id)];
}
function fieldError(tab, message) {
  return Object.assign(new Error(message), { tab });
}
function validateDates(v, t) {
  const x = { ...v, ...dates(v), daysPerMonth: +v.daysPerMonth || MD_PER_MM, matchingVersion: 2 };
  const timeline = [x.due, x.billingStart, x.billingEnd, x.endDate].filter(Boolean);
  if (timeline.some((s, i) => i && s < timeline[i - 1]))
    throw fieldError(
      1,
      t(
        'Ngày bắt đầu và kết thúc tính phí phải nằm trong khoảng phân bổ đó.',
        'Billing dates must fall within the assignment period.',
      ),
    );
  if (x.allocationMonths === 0 || (x.client !== 'N/A' && x.months === 0 && x.billingEnd))
    throw fieldError(
      1,
      t('Khoảng thời gian phải có ngày làm việc.', 'Include at least one working day.'),
    );
  return x;
}
function prepare(d, v, t) {
  const rounds = (v.rounds || ['Technical','Customer']).map(r=>r.trim());
  const names = rounds.map(r=>interviewName(r,d.lang).toLowerCase());
  if (!rounds.length || names.includes('') || new Set(names).size!==names.length)
    throw fieldError(0,t('Nhập tên khác nhau cho từng loại phỏng vấn.', 'Enter a unique name for each interview type.'));
  v = {...v,rounds};
  if (v.pending)
    throw fieldError(
      0,
      t('Áp dụng hoặc hủy tệp JD trước khi gửi.', 'Apply or cancel the pending JD.'),
    );
  if (
    split(v.bonus || '').some((x) =>
      split(v.skills).some((y) => y.toLowerCase() === x.toLowerCase()),
    )
  )
    throw fieldError(
      0,
      t('Chỉ chọn một loại cho mỗi kỹ năng.', 'Choose one requirement type per skill.'),
    );
  if (
    !v.title.trim() ||
    !v.client ||
    !v.city ||
    !split(v.skills).length ||
    !v.due ||
    v.due < date() ||
    !Number.isInteger(+v.qty) ||
    +v.qty < 1
  )
    throw fieldError(
      !v.title.trim() ||
        !v.city ||
        !split(v.skills).length ||
        !Number.isInteger(+v.qty) ||
        +v.qty < 1
        ? 0
        : 1,
      t(
        'Kiểm tra tên vị trí, kỹ năng, số lượng, địa điểm, dự án và ngày cần người.',
        'Check title, skills, headcount, location, project and start date.',
      ),
    );
  const x = validateDates(v, t);
  delete x.matchesConfirmed;
  if (x.client === 'N/A') {
    x.billingStart = '';
    x.billingEnd = '';
  }
  if (x.client === 'N/A' && !x.purpose.trim())
    throw fieldError(
      1,
      t('Nhập lý do tuyển khi chưa có dự án.', 'Enter a reason for hiring without a project.'),
    );
  if (x.kind === 'backfill' && !x.vacancy?.trim())
    throw fieldError(0, t('Nhập mã vị trí cần thay thế.', 'Enter the vacant position ID.'));
  if (x.inputRate && (+x.inputRate <= 0 || (x.currency === 'VND' && !(+x.fx > 0))))
    throw fieldError(1, 'Check the budget.');
  if (!v.matchesConfirmed && (ids(v).length || v.external))
    throw fieldError(2, t('Lưu nháp để kiểm tra lại đề xuất.', 'Save draft to review selections.'));
  const list = profiles(d, x),
    selected = ids(v).map((k) => list.find((r) => r.key === k));
  if (selected.length > +v.qty || selected.some((r) => !r))
    throw fieldError(
      2,
      t(
        'Kiểm tra lại danh sách đã chọn sau khi thay đổi yêu cầu.',
        'Review the shortlist after changing requirements.',
      ),
    );
  x.suggestions = selected
    .filter((r) => !r.ready)
    .map((r) => ({ id: r.p.id, internal: r.internal }));
  for (const field of ['hmInternal', 'hmTalent'])
    x[field] = selected.filter((r) => r.ready && r.field === field).map((r) => r.p.id);
  if (
    (x.external &&
        selected.length < +x.qty &&
        list.some((r) => r.internal && r.ready && !x.hmInternal.includes(r.p.id))) &&
    !x.hmReason?.trim()
  )
    throw fieldError(2, 'Reason required');
  if (x.suggestions.length && !x.reviewNote?.trim()) throw fieldError(2,'Reason required');
  x.hmReason = [x.suggestions.length ? x.reviewNote : '', x.external && selected.length < +x.qty ? x.hmReason : ''].filter(Boolean).join(' / ');
  x.external = x.external && selected.length < +x.qty;
  return x;
}
export function Builder({ d, original }) {
  const l = useLanguage(),
    { tr, locale } = l,
    t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const storage = 'seta-hiring-draft-v3/' + d.access.identity + '/' + (original?.id || 'new');
  const [tab, pickTab] = useState(0);
  function showTab(index) {
    pickTab(index);
    form.current?.querySelector('.jdBody')?.scrollTo?.(0, 0);
  }
  const [saved] = useState(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(storage));
      return draft?.rows?.length &&
        draft.rev === (original?.history?.length || 0) &&
        !draft.rows.some((v) => !original && d.jobs.some((j) => j.id === v.id))
        ? draft
        : null;
    } catch {
      return null;
    }
  });
  const [rows, update] = useState(
      () => saved?.rows || [original ? initialValues(d, original) : blank(d)],
    ),
    [active, select] = useState(saved?.active || 0),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [message, notify] = useState(saved ? 'restored' : ''),
    [filter, search] = useState('');
  const dirty = useRef(!!saved),
    lastSaved = useRef(null),
    form = useRef(null);
  const v = rows[active],
    ready = !busy && !v.pending;
  const rounds = v.rounds || ['Technical','Customer'];
  const confirmed = v.matchesConfirmed === true && !v.pending;
  const list = confirmed ? profiles(d, v) : [],
    taken = new Set(rows.flatMap((x, i) => (i === active ? [] : ids(x))));
  const pending = ids(v).filter((k) => !list.some((r) => r.key === k));
  const projects = [
    ...new Set(
      [
        'N/A',
        ...choices(d.db, 'Project'),
        ...d.jobs.flatMap((j) => [j.client, j.project]).filter(x=>!settings(d.db,'Project',x).disabled),
        v.client,
      ].filter(Boolean),
    ),
  ];
  const canRate = d.access.forJob({client:v.client,project:v.project}).field('rate')>0 && (d.hm || d.access.field('rate')===2);
  const managersList = [
    { id: 'hiring_manager', name: 'Hiring Manager' },
    ...(d.db.directory || []).filter((u) => !u.disabled && u.roles?.includes('hiring_manager')),
  ];
  const [copySearch, setCopySearch] = useState('');
  const [copyOpen, setCopyOpen] = useState(false);
  const options = d.jobs.filter(
    (j) =>
      j.requesterId === d.access.identity ||
      j.submittedBy === d.access.identity ||
      (d.hm && !j.requesterId && j.client === 'Aeris'),
  );
  function persist(items) {
    try {
      const fields = new Set([
        ...copyable,
        ...projectDefaults,
        'linkedRequest','reviewNote',
        'matchesConfirmed',
        'id',
        'gate',
        'due',
        'endDate',
        'billingStart',
        'billingEnd',
        'kind',
        'dispute','vacancy','commercialStatus','backfillCount','vacancyReason','leaveDate','languageScale','languageLevel','languageUse','certificate','costCenter','investmentOwner','investmentBudget','planRef','planSeats','planStatus','reviewDate','pricingModel','contractValue',
        'demandType',
        'inputRate',
        'currency',
        'fx',
        'daysPerMonth',
        'unit',
        'months',
        'pending',
        'levels',
        'experience',
        'hmInternal',
        'hmTalent',
        'hmReason',
        'external',
      ]);
      const safe = items.map((x) =>
        Object.fromEntries(Object.entries(x).filter(([k]) => fields.has(k))),
      );
      localStorage.setItem(
        storage,
        JSON.stringify({ rows: safe, active, rev: original?.history?.length || 0 }),
      );
      lastSaved.current = { items, active };
      return true;
    } catch {
      notify('failed');
      return false;
    }
  }
  useEffect(() => {
    if (
      dirty.current &&
      (lastSaved.current?.items !== rows || lastSaved.current?.active !== active)
    )
      persist(rows);
  }, [rows, active]);
  // Names the field that is wrong, in our own words, and marks it; no browser bubble.
  function problem(el) {
    // Only the label's own words: a select's label also contains every option.
    const own = (node) =>
      [...(node?.childNodes || [])]
        .filter((n) => n.nodeType === 3 || n.tagName === 'SPAN')
        .map((n) => n.textContent)
        .join(' ');
    const name = (el.getAttribute('aria-label') || own(el.labels?.[0]) || '')
        .replace(/\s*\*?\s*$/, '')
        .trim(),
      s = el.validity;
    el.setAttribute('aria-invalid', 'true');
    el.addEventListener(
      el.tagName === 'SELECT' ? 'change' : 'input',
      () => el.removeAttribute('aria-invalid'),
      { once: true },
    );
    return s.valueMissing
      ? t(`Chưa nhập ${name}.`, `${name} is missing.`)
      : s.rangeOverflow
        ? t(`${name} không được lớn hơn ${el.max}.`, `${name} cannot be more than ${el.max}.`)
        : s.rangeUnderflow
          ? t(`${name} không được nhỏ hơn ${el.min}.`, `${name} cannot be less than ${el.min}.`)
          : t(`Kiểm tra lại ${name}.`, `Check ${name}.`);
  }
  function canNavigate(target) {
    for (let step = 0; step < target && target > tab; step++) {
      const invalid = Array.from(
        form.current.querySelector('#part-' + step).querySelectorAll('input,select,textarea'),
      ).find((el) => el.willValidate && !el.validity.valid);
      if (invalid) {
        showTab(step);
        const detail = invalid.closest('details');
        if (detail) detail.open = true;
        invalid.focus();
        fail(problem(invalid));
        return;
      }
      if (step === 0 && (!v.title.trim() || !split(v.skills).length || v.pending)) {
        showTab(step);
        fail(
          t(
            'Hoàn tất tên vị trí, kỹ năng và xử lý tệp JD trước khi tiếp tục.',
            'Complete the title and skills and resolve any pending JD first.',
          ),
        );
        return;
      }
      if (step === 1) {
        try {
          validateDates(v, t);
        } catch (err) {
          showTab(step);
          fail(err.message);
          return false;
        }
      }
    }
    return true;
  }
  function confirmPosition(advance) {
    if (advance && !canNavigate(tab + 1)) return;
    const next = rows.map((row, i) =>
      i === active
        ? { ...row, matchesConfirmed: !row.pending && split(row.skills).length > 0 }
        : row,
    );
    const stored = persist(next);
    if (!stored && !advance) return;
    dirty.current = true;
    if (stored) notify(advance ? '' : 'saved');
    update(next);
    fail('');
    if (advance) showTab(tab + 1);
  }
  async function resetDraft() {
    const prompt = original
      ? t(
          'Bỏ thay đổi và mở lại yêu cầu ban đầu?',
          'Discard edits and restore the original request?',
        )
      : t(
          'Xóa tất cả vị trí và bản nháp của nhóm này?',
          'Clear all positions and the draft for this group?',
        );
    const savedDraft=!original && !!localStorage.getItem(storage);
    const answer=await ask(prompt,undefined,savedDraft);
    if (!answer) return;
    if(savedDraft){
      try {
        const key=storage+'/history';
        const history=JSON.parse(localStorage.getItem(key)||'[]');
        history.push({by:d.access.identity,at:Date.now(),reason:answer,count:rows.length,state:'Cancelled'});
        localStorage.setItem(key,JSON.stringify(history));
      }catch{notify('failed');return;}
    }
    try {
      localStorage.removeItem(storage);
    } catch {
      notify('failed');
      return;
    }
    dirty.current = false;
    lastSaved.current = null;
    update([original ? initialValues(d, original) : blank(d)]);
    switchTo(0);
    showTab(0);
  }
  function modify(next) {
    dirty.current = true;
    notify('');
    update(next);
    fail('');
  }
  function patch(o) {
    modify(rows.map((row, i) => (i === active ? change(row, o) : row)));
  }
  function switchTo(i) {
    showTab(tab);
    notify('');
    select(i);
    search('');
    fail('');
    form.current?.scrollTo?.(0, 0);
  }
  function add(copy) {
    const base = blank(d);
    const next = {
      ...(copy ? v : base),
      ...Object.fromEntries(projectDefaults.map((k) => [k, v[k]])),
      matchesConfirmed: false,
      id: base.id,
      hmInternal: [],
      hmTalent: [],
      hmReason: '', reviewNote:'',
      external: false,
      kind: 'new',
      vacancy: '',
    };
    if (!copy)
      Object.assign(next, {
        city: v.city,
        due: v.due,
        endDate: v.endDate,
      });
    modify([...rows, next]);
    switchTo(rows.length);
  }
  function submit(e) {
    e.preventDefault();
    if (!ready) return;
    const prepared = [],
      used = new Set(),
      vacancies = new Set();
    for (const [i, row] of rows.entries()) {
      try {
        const x = prepare(d, row, t);
        for (const k of ids(row)) {
          if (used.has(k))
            throw fieldError(
              2,
              t(
                'Một người chỉ được đề xuất cho một vị trí.',
                'A person can only be proposed once.',
              ),
            );
          used.add(k);
        }
        if (x.kind === 'backfill') {
          const key = x.vacancy.trim().toLowerCase();
          if (vacancies.has(key)) throw Error('Position already requested.');
          vacancies.add(key);
        }
        prepared.push(x);
      } catch (err) {
        switchTo(i);
        showTab(err.tab ?? 0);
        fail((row.title || t('Vị trí ', 'Position ') + (i + 1)) + ': ' + tr(err.message));
        return;
      }
    }
    const batch = original?.requestGroup || uid();
    d.write(
      ['Submitted', prepared.map((x) => x.title).join(', ')],
      (db) => {
        for (const x of prepared) {
          const row = original
            ? db.jobs.find((r) => r.id === original.id)
            : { id: x.id, gate: 'Hiring Manager' };
          if (
            !row ||
            row.gate !== 'Hiring Manager' ||
            (!original && db.jobs.some((r) => r.id === x.id))
          )
            throw Error('Record changed or unavailable. Refresh and review.');
          saveIntake(db, row, x, t, d, !original);
          row.domain = x.domain?.trim() || '';
          row.similarProjects = !!x.similarProjects;
          row.recencyMonths = Number(x.recencyMonths) || 0;
          row.requestGroup = batch;
          if (!original && x.linkedRequest && d.access.data.jobs.some(old=>old.id===x.linkedRequest))
            row.linkedRequest=x.linkedRequest;
          if (!original) db.jobs.push(row);
        }
      },
      () => {
        dirty.current = false;
        localStorage.removeItem(storage);
        d.nav('demand', { modal: 'job', id: prepared[0].id });
      },
    );
  }
  const field = (k, label, type = 'text', opts = {}) => {
    const attr = {
      name: k === 'inputRate' ? 'monthly' : k,
      value: v[k] ?? '',
      onChange: (e) => patch({ [k]: e.target.value }),
      ...opts,
    };
    return (
      <label>
        {label}
        {Array.isArray(type) ? (
          <select {...attr}>
            {type.map((option) => {
              const key={priority:'Priority',grade:'Seniority',contract:'Contract type',city:'Work location',client:'Project'}[k];
              const [val, text] = Array.isArray(option) ? option : [option, (key && settings(d.db,key,option)[l.lang]) || tr(option)];
              return (
                <option key={val} value={val}>
                  {text}
                </option>
              );
            })}
          </select>
        ) : type === 'area' ? (
          <textarea rows={2} {...attr} />
        ) : (
          <input type={type} {...attr} />
        )}
      </label>
    );
  };
  const selected = ids(v).length,
    open = Math.max(0, +v.qty - selected),
    review = list.some((r) => !r.ready && ids(v).includes(r.key));
  const period = dates(v);
  const renderDates = (label, a, b) => (
    <div className="jdDates">
      <div key={a}>
        <strong>
          {label}
          {(a === 'due' ? period.allocationMonths : period.months) > 0 && (
            <output style={{ float: 'right' }}>
              {Math.round(
                (a === 'due' ? period.allocationMonths : period.months) * MD_PER_MM,
              )}{' '}
              {t('ngày công', 'days')}
            </output>
          )}
        </strong>
        {field(a, t('Bắt đầu', 'Start'), 'date', {
          'aria-label': label + ' / ' + t('Bắt đầu', 'Start'),
          required: a === 'due',
          min: a === 'due' ? date() : a === 'billingStart' ? v.due : undefined,
          max: a === 'billingStart' ? v.endDate || undefined : undefined,
          value: a === 'billingStart' ? period.billingStart : v[a] || '',
        })}
        {field(b, t('Kết thúc', 'End'), 'date', {
          'aria-label': label + ' / ' + t('Kết thúc', 'End'),
          min: v[a] || v.due,
          max: b === 'billingEnd' ? v.endDate || undefined : undefined,
          value: b === 'billingEnd' ? period.billingEnd || '' : v[b] || '',
        })}
      </div>
    </div>
  );
  const revenue = +v.inputRate * (v.unit === 'Day' ? +v.daysPerMonth || MD_PER_MM : 1) * +v.qty * period.months;
  const skills = split(v.skills),
    bonus = split(v.bonus || '').filter((s) => !skills.includes(s));
  const catalog = [
    ...new Set(
      [...d.people, ...d.candidates, ...d.jobs]
        .flatMap((x) => x.skills || []).filter(x=>!settings(d.db,'Skill',x).disabled)
        .concat(choices(d.db, 'Skill')),
    ),
  ].sort();
  const keys = [...skills, ...bonus];
  function updateSkill(s, kind) {
    const other = keys.filter((k) => k !== s);
    const keep = skills.filter((k) => k !== s),
      extra = other.filter((k) => !keep.includes(k));
    if (kind === 'required') keep.push(s);
    if (kind === 'bonus') extra.push(s);
    patch({ skills: keep.join(', '), bonus: extra.join(', ') });
  }
  const missingReason =
    (!!v.external &&
      open > 0 &&
      list.some((r) => r.internal && r.ready && !v.hmInternal.includes(r.p.id)));
  return (
    <form
      className="jdBuilder"
      ref={form}
      onSubmit={submit}
      onInvalidCapture={(e) => {
        const section = e.target.closest('[data-part]');
        if (!section) return;
        if (form.current.querySelector(':invalid') !== e.target) {
          e.preventDefault();
          return;
        }
        flushSync(() => pickTab(+section.dataset.part));
        const detail = e.target.closest('details');
        if (detail) detail.open = true;
        e.target.focus();
        e.preventDefault();
        fail(problem(e.target));
      }}
    >
      <div
        className="requestTabs"
        role="tablist"
        aria-label={t('Nội dung yêu cầu', 'Request sections')}
      >
        {[
          t('Mô tả công việc', 'Job description'),
          t('Dự án', 'Project details'),
          t('Nhân sự phù hợp', 'Matching people'),
        ].map((label, i) => (
          <button
            type="button"
            key={i}
            id={'part-tab-' + i}
            role="tab"
            aria-selected={tab === i}
            aria-controls={'part-' + i}
            tabIndex={i === tab ? 0 : -1}
            onClick={() => canNavigate(i) && showTab(i)}
            onKeyDown={(e) => {
              if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
                e.preventDefault();
                const n =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? 2
                      : (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
                if (!canNavigate(n)) return;
                showTab(n);
                form.current.querySelector('#part-tab-' + n).focus();
              }
            }}
          >
            {label}
            {i === 2 && confirmed && <span>{list.length}</span>}
          </button>
        ))}
      </div>
      <div className="jdBody">
        {original?.reason && <blockquote>{original.reason}</blockquote>}
        <div className="jdTop" hidden={tab !== 0}>
          {!original && (
            <>
              <button type="button" aria-expanded={copyOpen} disabled={busy}
                onClick={() => { setCopyOpen(!copyOpen); setCopySearch(''); }}>
                <Copy size={15}/>{t('Dùng yêu cầu cũ', 'Duplicate request')}
              </button>
              <button disabled={!ready} type="button" onClick={() => add(false)}>
                <Plus size={16} />
                {t('Thêm vị trí', 'Add position')}
              </button>
              <button disabled={!ready} type="button" onClick={() => add(true)}>
                <Copy size={15} />
                {t('Sao chép vị trí', 'Copy position')}
              </button>
            </>
          )}
          <button className="jdClear" type="button" disabled={busy} onClick={resetDraft}>
            <Trash2 size={15} />
            {original
              ? t('Bỏ thay đổi', 'Discard edits')
              : t('Xóa tất cả thông tin', 'Clear all information')}
          </button>
        </div>
        {copyOpen && !original && tab === 0 && <section className="jdCopies">
          <input type="search" autoFocus placeholder={t('Tìm vị trí hoặc dự án', 'Search positions or projects')}
            value={copySearch} onChange={e=>setCopySearch(e.target.value)}
            onKeyDown={e=>{ if(e.key==='Enter') e.preventDefault(); if(e.key==='Escape'){e.preventDefault();setCopyOpen(false);} }}/>
          <div>
            {options.filter(j=>[j.title,j.client].join(' ').toLowerCase().includes(copySearch.trim().toLowerCase())).map(old=>{
              const batch = old.requestGroup ? options.filter(j=>j.requestGroup===old.requestGroup && !j.parent) : [];
              const duplicate = async items => {
                if ((dirty.current || v.title || rows.length>1) && !(await ask(t('Thay nội dung bản nháp bằng bản sao?', 'Replace this draft with a copy?')))) return;
                modify(items.map(j=>({...blank(d,j),linkedRequest:j.id})));
                switchTo(0);
                setCopyOpen(false);
              };
              return <div key={old.id}><span><b>{old.title}</b><small>{old.client} / {old.qty} {t('người','people')} / {old.due && l.fullDate(old.due)}</small></span>
                <button type="button" disabled={busy} onClick={()=>duplicate([old])}>{t('Dùng vị trí này','Copy position only')}</button>
                {batch.length>1 && <button type="button" disabled={busy} onClick={()=>duplicate(batch)}>{t('Cả nhóm','Copy group')} ({batch.length})</button>}
              </div>;
            })}
            <small className="noCopies">{t('Không tìm thấy yêu cầu phù hợp.', 'No matching requests.')}</small>
          </div>
        </section>}
        {rows.length > 1 && (
          <div className="jdSwitch">
            {rows.map((x, i) => (
              <button
                type="button"
                key={x.id}
                disabled={busy}
                aria-pressed={active === i}
                onClick={() => switchTo(i)}
              >
                {x.pending ? 'JD! ' : ''}
                {i + 1}. {x.title || t('Vị trí mới', 'New position')} ({x.qty})
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (await ask(t('Xóa vị trí đang chọn?', 'Remove this position?'))) {
                  modify(rows.filter((_, i) => i !== active));
                  switchTo(Math.max(0, active - 1));
                }
              }}
            >
              <Trash2 size={15} />
              {t('Bỏ vị trí', 'Remove position')}
            </button>
          </div>
        )}
        <div className="jdSheet" key={v.id}>
          <section
            role="tabpanel"
            id="part-0"
            aria-labelledby="part-tab-0"
            data-part="0"
            hidden={tab !== 0}
          >
            <UploadJD db={d.db} {...{ v, patch, t, l, busy, wait }} />
            {original?.reason && <><p>{original.reason}</p>{field('dispute',t('Giải trình bất đồng để TAM trình CPO','Request escalation to CPO'),'area')}</>}
            <div className="jdFields">
              {field('title', tr('Position title'), 'text', { required: true,list:'jobTitles' })}
              <datalist id="jobTitles">{choices(d.db,'Job title').map(title=><option key={title} value={title}/>)}</datalist>
              {field('grade', t('Cấp bậc', 'Seniority'), [
                ['', t('Không yêu cầu', 'Any')],
                ...new Set([...choices(d.db,'Seniority'), v.grade].filter(Boolean)),
              ])}
              {original?.alternative && <p className="notice">TAM / {original.alternative.qty} × {original.alternative.requiredPct}% / {original.alternative.reason}</p>}
              {original?.proposedCount && <p className="notice">{t('Số người đề xuất','Proposed headcount')} {original.proposedCount}</p>}
              <div className="jdCapacity">
                {field('qty', t('Số lượng', 'Headcount'), 'number', { required:true, min:1 })}
                {field('requiredPct',t('Effort (%)','Effort per person (%)'),'number',{min:1,max:100,required:true})}
                <div className="effortField jdComputed">
                  <span>{t('Tổng','Total')}</span>
                  <output aria-label={t('Tổng FTE','Total FTE')}>
                    {+v.qty > 0 && +(v.requiredPct ?? 100) > 0 && +(v.requiredPct ?? 100) <= 100
                      ? +(+v.qty * +(v.requiredPct ?? 100) / 100).toFixed(2) + ' FTE' : '—'}
                  </output>
                </div>
              </div>
              {+v.qty>1 && field('staffing',t('Điều kiện triển khai','Staffing requirement'),[['',t('Chọn','Choose')],'Flexible','Minimum','All'],{required:true})}
              {+v.qty>1 && v.staffing==='Minimum' && field('minPeople',t('Số người tối thiểu','Minimum people'),'number',{min:1,max:v.qty,required:true})}
              {field(
                'city',
                tr('Work location'),
                [['', t('Chọn địa điểm', 'Choose location')], ...new Set([...choices(d.db,'Work location'),v.city].filter(Boolean))],
                { required: true },
              )}
              {field('priority', tr('Priority'), [...new Set([...choices(d.db,'Priority'),v.priority].filter(Boolean))])}
              {field(
                'kind',
                tr('Hiring type'),
                [
                  ['new', t('Tuyển mới', 'New hire')],
                  ['backfill', t('Tuyển thay thế', 'Backfill')],
                ],
                {
                  onChange: (e) =>
                    patch({
                      kind: e.target.value,
                      backfillCount:1,
                    }),
                },
              )}
              {v.kind === 'backfill' && <>
                {+v.qty>1 && field('backfillCount',t('Số người cần tuyển thay thế','Replacement headcount'),'number',{min:1,max:v.qty,required:true})}
                {field('vacancy',+v.backfillCount>1?t('Mã vị trí, cách nhau bằng dấu phẩy','Vacancy IDs, comma separated'):tr('Vacant position ID'),'text',{required:true})}
                {field('vacancyReason',t('Lý do thay thế','Replacement reason'))}
                {field('leaveDate',t('Ngày rời vị trí','Release date'),'date')}
                <small>{t('Tuyển mới','New hire')} {Math.max(0,v.qty-(v.backfillCount||1))}</small>
              </>}
              {field('contract', t('Loại hợp đồng', 'Contract type'), [
                ['', '—'],
                ...new Set(
                  [...choices(d.db,'Contract type'), v.contract].filter(Boolean),
                ),
              ])}
              {field(
                'demandType',
                tr('Demand type'),
                ['Confirmed', 'Pipeline', 'Strategic', 'Internal'],
                {onChange:e=>patch({demandType:e.target.value,commercialStatus:''})},
              )}
            </div>
            <div className="jdOptions">
            <details className="forecastSettings">
              <summary>{t('Điều kiện thương mại và đầu tư','Commercial and investment terms')}</summary>
              <div className="jdFields">
              {['Internal','Strategic'].includes(v.demandType)?<>
                {field('costCenter','Cost Center')}{field('investmentOwner',t('Chủ ngân sách','Investment owner'))}
                {field('planRef',t('Mã kế hoạch','Plan ID'))}
                {field('planSeats',t('Định biên','Planned headcount'),'number',{min:1})}
                {field('planStatus',t('Trạng thái kế hoạch','Plan status'),[['',t('Chưa xác nhận','Unconfirmed')],['Approved',t('Đã duyệt','Approved')],['Outside',t('Ngoài kế hoạch','Outside plan')]])}
                {field('investmentBudget',t('Ngân sách kỳ đầu tư (USD)','Investment budget (USD)'),'number',{min:1})}
                {field('reviewDate',t('Ngày đánh giá lại','Review date'),'date')}
              </>:<>
                <label className="requestCheck"><input type="checkbox" checked={!!v.customerApprovalRequired} onChange={e=>patch({customerApprovalRequired:e.target.checked})}/>{t('Khách hàng cần xác nhận ứng viên','Customer approval required')}</label>
                {field('commercialStatus',t('Trạng thái hợp đồng','Contract status'),[['',t('Theo loại nhu cầu','From demand type')],['Unconfirmed',t('Chưa xác nhận','Unconfirmed')],'Pipeline','Negotiating','Verbal Confirmation','Pending Signature','Signed','Lost'])}
                {field('pricingModel',t('Mô hình thương mại','Pricing model'),['Time & Material','Fixed Price','Dedicated Team','Staff Augmentation','Hybrid'])}
                {['Fixed Price','Dedicated Team','Hybrid'].includes(v.pricingModel) && field('contractValue',t('Tổng giá trị hợp đồng (USD)','Total contract value (USD)'),'number',{min:1})}
              </>}
              </div>
            </details>
            <details className="forecastSettings">
              <summary>{t('Ngoại ngữ và chứng chỉ','Languages and certificates')}</summary>
              <div className="jdFields">
              {field('languageScale',t('Chuẩn ngoại ngữ','Language scale'),[['','—'],'CEFR','JLPT','TOPIK'],{onChange:e=>patch({languageScale:e.target.value,languageLevel:''})})}
              {v.languageScale && field('languageLevel',t('Mức tối thiểu','Minimum proficiency'),['',...({CEFR:['A1','A2','B1','B2','C1','C2'],JLPT:['N5','N4','N3','N2','N1'],TOPIK:[1,2,3,4,5,6]})[v.languageScale]])}
              {v.languageScale && field('languageUse',t('Tình huống sử dụng','Practical use'))}
              {field('certificate',t('Chứng chỉ yêu cầu','Required certificate'))}
              </div>
            </details>
            <details className="forecastSettings jdRounds">
              <summary>{tr('Interview type')} ({rounds.length})</summary>
              {rounds.map((key,index)=><div key={index}>
                <span>{index+1}.</span>
                <input aria-label={tr('Interview type')+' '+(index+1)}
                  value={interviewName(key,l.lang)}
                  onChange={e=>patch({rounds:rounds.map((r,i)=>i===index?e.target.value:r)})}/>
                <button type="button" disabled={rounds.length===1}
                  aria-label={t('Xóa loại phỏng vấn ','Remove interview type ')+(index+1)}
                  onClick={()=>patch({rounds:rounds.filter((_,i)=>i!==index)})}>×</button>
              </div>)}
              <button className="link" type="button" onClick={()=>patch({rounds:[...rounds,'']})}>
                {t('+ Thêm loại phỏng vấn','+ Add interview type')}
              </button>
            </details>
            </div>
            <div className="jdFields jdSkillInput">
              {field('skills', t('Kỹ năng bắt buộc', 'Required skills'), 'text', {
                required: true,
                'aria-label': tr('Required skills, separated by commas'),
                placeholder: t('Ví dụ Go, AWS', 'e.g. Go, AWS'),
              })}
              {field('bonus', t('Kỹ năng ưu tiên', 'Preferred skills'), 'text', {
                placeholder: t('Phân cách bằng dấu phẩy', 'Separate with commas'),
              })}
              <label>
                {t('Tìm kỹ năng', 'Search skills')}
                <input list="jdCatalog" value={filter} onChange={(e) => search(e.target.value)} />
                <datalist id="jdCatalog">
                  {catalog.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </label>
              <button
                type="button"
                disabled={!filter.trim() || keys.includes(filter.trim())}
                onClick={() => {
                  updateSkill(filter.trim(), 'required');
                  search('');
                }}
              >
                <Plus size={14} />
                {t('Thêm kỹ năng', 'Add skill')}
              </button>
            </div>
            {keys.length > 0 && (
              <div className="jdScroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        tr('Skills'),
                        t('Phân loại', 'Requirement'),
                        t('Mức tối thiểu', 'Minimum level'),
                        t('Kinh nghiệm tối thiểu', 'Minimum experience'),
                        '',
                      ].map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((s, i) => (
                      <tr key={s}>
                        <th>{s}</th>
                        <td>
                          <select
                            aria-label={s}
                            value={i < skills.length ? 'required' : 'bonus'}
                            onChange={(e) => updateSkill(s, e.target.value)}
                          >
                            <option value="required">{t('Bắt buộc', 'Required')}</option>
                            <option value="bonus">{t('Ưu tiên', 'Preferred')}</option>
                          </select>
                        </td>
                        {['levels', 'experience'].map((k, n) => (
                          <td key={k}>
                            <select
                              name={(n ? 'years' : 'level') + i}
                              aria-label={s + ' / ' + (n ? t('năm', 'years') : t('mức', 'level'))}
                              value={v[k]?.[s] || (n ? 0 : 1)}
                              onChange={(e) => patch({ [k]: { ...v[k], [s]: e.target.value } })}
                            >
                              {(n
                                ? [0, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
                                : [1, 2, 3, 4, 5]
                              ).map((x) => (
                                <option value={x} key={x}>
                                  {n
                                    ? x === 0
                                      ? t('Không yêu cầu', 'Any')
                                      : x === 0.5
                                        ? t('6 tháng', '6 months')
                                        : x === 11
                                          ? t('Trên 10 năm', 'Over 10 years')
                                          : x + t(' năm', ' years')
                                    : x +
                                      ' – ' +
                                      [
                                        t('Cơ bản', 'Fundamental'),
                                        t('Đang phát triển', 'Developing'),
                                        t('Thành thạo', 'Proficient'),
                                        t('Nâng cao', 'Advanced'),
                                        t('Chuyên gia', 'Expert'),
                                      ][x - 1]}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}
                        <td>
                          <button
                            type="button"
                            aria-label={t('Xóa ', 'Remove ') + s}
                            onClick={() => updateSkill(s, '')}
                          >
                            <X size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <details className="jdDescriptions">
              <summary>{t('Mô tả chi tiết', 'Detailed description')}</summary>
              <div className="jdText">
                {Object.entries(jdLabels).map(([k, n]) => (
                  <React.Fragment key={k}>{field(k, l.tr(n), 'area')}</React.Fragment>
                ))}
              </div>
            </details>
          </section>
          <section
            role="tabpanel"
            id="part-1"
            aria-labelledby="part-tab-1"
            data-part="1"
            hidden={tab !== 1}
          >
            <div className="jdFields">
              {field('client', tr('Project'), [['', tr('Choose a project')], ...projects], {
                required: true,
                onChange: (e) => {
                  const client = e.target.value,
                    old = d.jobs.find((j) => j.client === client && j.projectEnd >= date());
                  patch({
                    client,
                    am: old?.am || managers[client] || '',
                    projectStart: old?.projectStart || '',
                    projectEnd: old?.projectEnd || '',
                  });
                },
              })}
              {v.client !== 'N/A' && field('am', t('Phụ trách khách hàng (AM)', 'Account Manager'))}
              {v.client !== 'N/A' && field('contractRef', t('Mã hợp đồng', 'Contract reference'))}
              {(d.rec || d.access.has('ta_manager')) && v.client!=='N/A' &&
                field(
                  'hmId',
                  tr('Requesting hiring manager'),
                  managersList.map((u) => [u.id, tr(u.name)]),
                  { required: true },
                )}
              {field('purpose', t('Lý do tuyển', 'Why we are hiring'), 'text', {
                required: v.client === 'N/A',
              })}
            </div>
            {renderDates(t('Thời gian tham gia dự án', 'Allocation'), 'due', 'endDate')}
            {v.client !== 'N/A' && (
              <details className="forecastSettings billingTerms">
                <summary>{canRate ? t('Kỳ tính phí và giá bán (tùy chọn)', 'Billing period and rate (optional)') : t('Kỳ tính phí (tùy chọn)', 'Billing period (optional)')}</summary>
                {renderDates(t('Tính phí khách hàng', 'Billing'), 'billingStart', 'billingEnd')}
                {!canRate && v.client && <small>{t('Bạn không có quyền xem giá bán của dự án này.', 'You do not have access to this project’s client rate.')}</small>}
                {canRate && (
                  <div className="jdFields">
                    {field(
                      'inputRate',
                      t('Giá bán mỗi người (tùy chọn)', 'Rate per person (optional)'),
                      'number',
                      {
                        min: 0.01,
                        step: 'any',
                        'aria-label': tr('Client rate (USD/month, optional)'),
                      },
                    )}
                    {field('currency', t('Tiền tệ', 'Currency'), ['USD', 'VND'])}
                    {field('unit', t('Đơn vị', 'Unit'), ['Month', 'Day'])}
                    {v.currency === 'VND' &&
                      field('fx', 'VND / USD', 'number', { min: 1, required: !!v.inputRate })}

                    {period.billingEnd ? (
                      // Worked out from the billing dates, so it reads as a figure, not a box to fill.
                      <div className="jdComputed">
                        <span>{t('Số tháng tính phí', 'Billable months')}</span>
                        <output>
                          {period.months
                            ? Number(Number(period.months).toFixed(2)) + t(' tháng', ' months')
                            : '—'}
                        </output>
                      </div>
                    ) : (
                      field('months', t('Số tháng tính phí', 'Billable months'), 'number', {
                        min: 0,
                        step: 'any',
                        value: v.months || '',
                      })
                    )}
                    {revenue > 0 && d.access.field('margin') > 0 && (
                      <div className="jdRevenue">
                        {t('Doanh thu dự kiến', 'Estimated revenue')}
                        <strong>
                          {revenue.toLocaleString(locale, { maximumFractionDigits: 2 })} {v.currency}
                        </strong>
                      </div>
                    )}
                  </div>
                )}
              </details>
            )}
          </section>
          <section
            role="tabpanel"
            id="part-2"
            aria-labelledby="part-tab-2"
            data-part="2"
            hidden={tab !== 2}
          >
            {!confirmed ? (
              <p className="jdAwait" role="status">
                {v.pending
                  ? t('Áp dụng hoặc hủy tệp JD trước.', 'Apply or cancel the pending JD.')
                  : !skills.length
                    ? t(
                        'Thêm kỹ năng bắt buộc để tìm người.',
                        'Add required skills to find people.',
                      )
                    : t(
                        'Lưu nháp hoặc chọn Tiếp tục để xem nhân sự phù hợp.',
                        'Save draft or choose Continue to see matches.',
                      )}
              </p>
            ) : (
              <>
                <Shortlist {...{ d, v, patch, t, l, rows: list, used: taken }} />
                {pending.length > 0 && (
                  <p role="alert">
                    {t(
                      'Có người không còn phù hợp với yêu cầu mới.',
                      'Some selections no longer match.',
                    )}{' '}
                    <button
                      type="button"
                      onClick={() =>
                        patch({
                          hmInternal: v.hmInternal.filter((id) => !pending.includes('i' + id)),
                          hmTalent: v.hmTalent.filter((id) => !pending.includes('t' + id)),
                        })
                      }
                    >
                      {t('Bỏ lựa chọn không còn phù hợp', 'Remove stale selections')}
                    </button>
                  </p>
                )}
                {review && field('reviewNote',t('Vì sao nên xem xét hồ sơ chưa đủ điều kiện?', 'Why consider these partial matches?'),'text',{required:true})}
                <div className="jdSource">
                  {open > 0 && (
                    <label>
                      <input
                        type="checkbox"
                        name="external"
                        aria-label={tr('Request external recruitment')}
                        checked={!!v.external}
                        onChange={(e) => patch({ external: e.target.checked, hmReason:e.target.checked?v.hmReason:'' })}
                      />
                      {t('Đề xuất tuyển ngoài cho ', 'Recruit externally for ')}
                      {open}
                      {t(' người còn thiếu', open === 1 ? ' remaining hire' : ' remaining hires')}
                    </label>
                  )}
                  {field(
                    'hmReason',
                    tr('Proposal rationale') +
                      (missingReason ? t(' (bắt buộc)', ' (required)') : ''),
                    'text',
                    { disabled: !v.external || open <= 0, required: missingReason, 'aria-label': tr('Proposal rationale') },
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
      <footer className="jdFoot">
        {error && <p role="alert">{error}</p>}
        <div>
          {message && (
            <span className="jdSaveState" role="status">
              {message === 'failed'
                ? t('Không thể cập nhật bản nháp', 'Draft storage unavailable')
                : message === 'restored'
                  ? t('Đã mở lại bản nháp', 'Draft restored')
                  : t('Đã lưu nháp', 'Draft saved')}
            </span>
          )}
        </div>
        <button type="button" onClick={() => confirmPosition(false)} disabled={busy}>
          {t('Lưu nháp', 'Save draft')}
        </button>
        {tab < 2 ? (
          <button
            type="button"
            key="next"
            className="primary"
            disabled={!ready}
            onClick={() => confirmPosition(true)}
          >
            {t('Tiếp tục', 'Continue')}
            <ArrowRight size={16} />
          </button>
        ) : (
          <button key="send" type="submit" className="primary" disabled={!ready}>
            {(d.rec || d.access.has('ta_manager')) && v.client!=='N/A'?t('Gửi HM xác nhận','Send to hiring manager'):tr('Send to TA Manager')}
            <ArrowRight size={16} />
          </button>
        )}
      </footer>
    </form>
  );
}
