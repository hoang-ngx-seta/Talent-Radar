import {endorsed,endorse} from '../staffingReview.js';
import { Editor } from './Editor.jsx';
import { managers } from './IntakePanel.jsx';
import { Logo } from '../Logo.jsx';

import originalCSS from '../style.css?inline';
import recruitingCSS from '../recruiting.css?inline';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw } from 'lucide-react';
import { RequestForm } from '../Intake.jsx';
import { Review } from '../Review.jsx';
import { policyFor } from '../access.js';
import { Language, language } from '../i18n.js';
import { seed } from '../model.js';
import { talent, band } from '../decision.js';
import { transition } from '../workflow.js';

const roles = ['hm', 'tam', 'cpo', 'ceo'],
  gates = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'];
const job = (db) => db.jobs.find((x) => x.id === (db.previewId || 'j6'));
const finance = {
  status: 'Budgeted',
  funded: 3,
  cost: 2700,
  internalCost: 2400,
  monthly: 4000,
  approvedLow: 1800,
  budget: 2350,
  cpoNote: 'Ưu tiên điều chuyển 1 người, tuyển thêm 2 để kịp bàn giao.',
};
export function sample(role) {
  const db = seed(),
    j = job(db);
  db.directory = [
    ...(db.directory || []),
    ...['ta_manager', 'cpo', 'ceo'].map((role, index) => ({
      id: 'demo-' + role,
      roles: [role],
      name: ['An · TAM', 'Bình · CPO', 'Chi · CEO'][index],
      scope: 'all',
    })),
  ];
  Object.assign(j, {
    gate: gates[Math.min(2, roles.indexOf(role))],
    ...(['hm', 'tam'].includes(role) ? { owner: null, low: null, high: null } : {}),
    staffing:'Flexible', project: j.client,
    city: 'Hà Nội',
    grade: 'Senior',
    purpose: 'Bổ sung đội backend cho giai đoạn tích hợp thanh toán của Aeris.',
    description: 'Phát triển API thanh toán, kiểm thử tích hợp và tối ưu hiệu năng dịch vụ.',
    kind: 'new',
  });
  if (role === 'ceo') transition(db, j.id, 'CPO', { ...finance, escalate: true });
  return db;
}
export function Old({ db, lang }) {
  const j = job(db),
    i = gates.indexOf(j.gate),
    access = policyFor(db, ['hiring_manager', 'ta_manager', 'cpo', 'ceo'][i]),
    l = language(lang, () => {});
  const d = {
    db,
    access,
    role: access.role,
    hm: i === 0,
    create: i === 0,
    plan: true,
    visible: db,
    jobs: db.jobs,
    people: db.people,
    candidates: db.candidates,
    talentMatches: (x) => talent(db, x),
    rateBand: (_, high) => band(j, high, db.rules),
    route: {},
    canReview: (r) => r === j.gate,
    write: () => {
      throw Error(lang === 'vi' ? 'Bản đối chiếu chỉ để xem' : 'Read-only comparison');
    },
  };
  return (
    <Language.Provider value={l}>
      <dialog
        open
        className="wide"
        style={{ width: 'min(720px,100%)', position: 'relative', margin: '0 auto' }}
      >
        <div className="modalhead">
          <h2>{l.tr(i ? 'Staffing request' : 'New business demand')}</h2>
        </div>
        <div className="inside">
          {i === 0 ? (
            <RequestForm d={d} original={j} />
          ) : (
            <>
              <div>
                <h2>{j.title}</h2>
                {j.client} · {j.qty} · {l.fullDate(j.due)} · {j.skills.join(', ')}
              </div>
              <Review d={d} j={j} />
            </>
          )}
        </div>
      </dialog>
    </Language.Provider>
  );
}
const originalStyle = (originalCSS + recruitingCSS).replaceAll(':root', ':host');
function Legacy(props) {
  const [root, set] = useState(null);
  const bind = React.useCallback((el) => {
    if (el) set(el.shadowRoot || el.attachShadow({ mode: 'open' }));
  }, []);
  return (
    <div className="legacy" ref={bind}>
      {root &&
        createPortal(
          <>
            <style>{originalStyle}</style>
            <div
              onSubmitCapture={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <Old {...props} />
            </div>
          </>,
          root,
        )}
    </div>
  );
}
function inputs(j) {
  return {
    ...j,
    skills: j.skills.join(', '),
    bonus: (j.bonus || []).join(', '),
    levels: j.minimum || {},
    experience: Object.fromEntries(j.skills.map((s, i) => [s, j['years' + i] || 0])),
    inputRate: j.inputRate ?? j.hmRate ?? '',
    currency: j.currency || 'USD',
    unit: j.unit || 'Month',
    daysPerMonth: 22,
    am: j.am ?? managers[j.client] ?? '',
    priority: j.priority || 'Medium',
    hmTalent: j.hmTalent || [],
    hmInternal: j.hmInternal || [],
    reviewed: false,
    purpose: j.purpose || '',
    reason: j.benchReason || '',
    selected: j.selected || [],
    talentIds: j.talentIds || [],
    owner: j.owner || '',
    low: j.low ?? '',
    high: j.high ?? '',
    ...(j.gate === 'CPO'
      ? {
          ...finance,
          funded: j.funded || j.qty,
          monthly: j.monthly,
          approvedLow: j.approvedLow || j.low,
          budget: j.budget || j.high,
          cost: j.cost || Math.max(j.high, 2700),
          internalCost: j.internalCost || 2400,
          cpoNote: j.cpoNote || '',
          ...(j.funded
            ? {
                status: j.status,
                internalCost: j.internalCost || j.cost || 2400,
              }
            : {}),
        }
      : {}),
  };
}
export function Preview() {
  const query = new URLSearchParams(location.search),
    initial = roles.find((r) => r === query.get('role')) || 'hm';
  const [db, setDb] = useState(() => sample(initial)),
    j = job(db),
    [v, set] = useState(() => inputs(j)),
    [lang, switchLang] = useState('vi'),
    [view, show] = useState(
      ['old', 'new'].includes(query.get('view')) ? query.get('view') : 'compare',
    ),
    [action, act] = useState(''),
    [note, write] = useState(''),
    [error, warn] = useState(''),
    [rev, bump] = useState(0);
  const drafts = React.useRef(new Map()),
    [busy, wait] = useState(false),
    [reviewer, assign] = useState('');
  const t = (a, b) => (lang === 'vi' ? a : b),
    l = language(lang, () => {}),
    i = gates.indexOf(j.gate),
    done = i < 0;
  function switchRole(r) {
    if (roles[i] === r) return;
    if (!done) drafts.current.set(roles[i], { db, v, note, action, reviewer });
    const saved = drafts.current.get(r);
    load(saved?.db || sample(r));
    if (saved) {
      set(saved.v);
      write(saved.note);
      act(saved.action);
      assign(saved.reviewer);
    }
  }
  function load(next) {
    wait(false);
    assign('');
    setDb(next);
    set(inputs(job(next)));
    warn('');
    act('');
    write('');
    bump((x) => x + 1);
  }
  const remaining = db.jobs.find((other) => other.parent === j.id);
  return (
    <div className="app">
      <header>
        <strong>
          <Logo />
          <span className="requestTitle">{t('Yêu cầu tuyển dụng', 'Staffing request')}</span>
        </strong>
        <nav>
          {roles.map((r, n) => (
            <button key={r} aria-pressed={n === i} disabled={busy} onClick={() => switchRole(r)}>
              {r.toUpperCase()}
            </button>
          ))}
        </nav>
        <nav>
          {['old', 'compare', 'new'].map((r, n) => (
            <button key={r} aria-pressed={view === r} onClick={() => show(r)}>
              {[t('Cũ', 'Original'), t('So sánh', 'Compare'), t('Mới', 'New')][n]}
            </button>
          ))}
        </nav>
        <button onClick={() => switchLang(lang === 'vi' ? 'en' : 'vi')}>
          {lang === 'vi' ? 'EN' : 'VI'}
        </button>
        <button
          title={t('Đặt lại', 'Reset')}
          disabled={busy}
          onClick={() => {
            drafts.current.clear();
            load(sample(roles[i] || 'hm'));
          }}
        >
          <RotateCcw size={16} />
        </button>
      </header>
      <div className={'stage ' + (done ? 'new' : view)}>
        {!done && (
          <aside>
            <h4>A　 {t('Hiện tại · Chỉ xem', 'Original · Read only')}</h4>
            <Legacy key={rev} db={db} lang={lang} />
          </aside>
        )}
        <main key={rev}>
          <h4>B　 {t('Đề xuất · Dữ liệu thử', 'Proposed · Sandbox')}</h4>
          {done ? (
            <article>
              <h1>
                {j.gate === 'Approved'
                  ? t('Đã phê duyệt', 'Approved')
                  : t('Đã từ chối', 'Declined')}
              </h1>
              <p>
                {j.client} · {j.title} · {j.reason || j.funded}
              </p>
              {remaining && (
                <button
                  className="primary"
                  onClick={() => {
                    drafts.current.clear();
                    load({ ...db, previewId: remaining.id });
                  }}
                >
                  {t(
                    'Xem ' + remaining.qty + ' vị trí còn lại',
                    'Review ' + remaining.qty + ' remaining positions',
                  )}
                </button>
              )}
              <button
                onClick={() => {
                  drafts.current.clear();
                  load(sample('hm'));
                }}
              >
                <RotateCcw size={16} />
                {t('Thử lại', 'Try again')}
              </button>
            </article>
          ) : (
            <Language.Provider value={l}>
              {j.gate==='CPO' && j.selected?.some(id=>!endorsed(j,id)) &&
                <button onClick={()=>{
                  const next=structuredClone(db), x=job(next);
                  const hm=policyFor(next,x.requesterId);
                  for(const id of x.selected)endorse(x,hm,id,'Preview · JD',true);
                  setDb(next);
                }}>{t('Mô phỏng HM xác nhận nhân sự','Simulate HM confirmation')}</button>}
              <Editor
                {...{
                  db,
                  j,
                  v,
                  set,
                  l,
                  action,
                  act,
                  note,
                  write,
                  error,
                  warn,
                  busy,
                  wait,
                  reviewer,
                  assign,
                }}
                save={(apply) => {
                  const next = structuredClone(db),
                    x = job(next);
                  const nextCount = apply(next, x);
                  if (nextCount) {
                    setDb(next);
                    set({ ...v, funded: nextCount });
                    act('');
                    write('');
                    return;
                  }
                  if (i !== 3)
                    drafts.current.set(roles[i], { db, v, note: '', action: '', reviewer: '' });
                  const target = gates.indexOf(x.gate);
                  if (target >= 0) {
                    drafts.current.delete(roles[target]);
                    if (target > i)
                      for (const r of roles.slice(target + 1)) drafts.current.delete(r);
                  }
                  load(next);
                  if (action === 'assign') set({ ...v, delegate: x.delegate, history: x.history });
                }}
              />
            </Language.Provider>
          )}
        </main>
      </div>
    </div>
  );
}
