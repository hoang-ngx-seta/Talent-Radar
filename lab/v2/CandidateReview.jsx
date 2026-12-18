import React, { useId, useRef, useState } from 'react';
import { useLanguage } from './i18n.js';
import {
  completeHandoff,
  handoffOwners,
  confirmTransfer,
  declineToPool,
  handoffSteps,
  payLevelText,
  salaryCheck,
  scoreFit,
} from './candidateFlow.js';
import { outcomes, stageKey } from './model.js';

const useT = () => {
  const { lang } = useLanguage();
  return (vi, en) => (lang === 'vi' ? vi : en);
};

// Pay assessment as a single status pill. Only the level, never the ceiling behind it.
export function PayLevel({ level }) {
  const t = useT(),
    x = payLevelText[level];
  if (!x) return null;
  return <span className={'tag payLevel ' + x.tone}>{t(x.vi, x.en)}</span>;
}

// Same tab pattern as the job detail: one pane visible, empty panes hidden.
export function CandidateTabs({ panes, initial }) {
  const t = useT();
  const names = {
    info: t('Thông tin', 'Information'),
    history: t('Lịch sử', 'History'),
    offer: t('Offer', 'Offer'),
    notes: t('Đánh giá và ghi chú', 'Rating and notes'),
  };
  const shown = panes.filter(([, body]) => body);
  const [tab, set] = useState(initial || shown[0]?.[0]);
  const current = shown.some(([id]) => id === tab) ? tab : shown[0]?.[0];
  return (
    <div className="candidateTabs">
      {shown.length > 1 && (
        <div className="jobTabs" role="tablist">
          {shown.map(([id]) => (
            <button
              type="button"
              key={id}
              role="tab"
              aria-selected={id === current}
              tabIndex={id === current ? 0 : -1}
              onClick={() => set(id)}
            >
              {names[id]}
            </button>
          ))}
        </div>
      )}
      {shown.map(([id, body]) => (
        <div key={id} role="tabpanel" aria-label={names[id]} hidden={id !== current}>
          {body}
        </div>
      ))}
    </div>
  );
}

function FitHint() {
  const t = useT(),
    id = useId(),
    ref = useRef(null);
  const open = (e) => {
    const tip = ref.current,
      r = e.currentTarget.getBoundingClientRect();
    tip.showPopover?.();
    tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = r.bottom + 6 + 'px';
  };
  const close = () => ref.current?.hidePopover?.();
  return (
    <span className="scoreWrap">
      <button
        type="button"
        className="scoreHint"
        aria-label={t('AI chấm điểm thế nào', 'How the AI scores')}
        aria-describedby={id}
        onClick={open}
        onFocus={open}
        onMouseEnter={open}
        onMouseLeave={close}
        onBlur={close}
      >
        ?
      </button>
      <span ref={ref} id={id} role="tooltip" popover="auto" className="scoreFormula">
        {t(
          'Kỹ năng bắt buộc 45%, cấp bậc 20%, kỹ năng ưu tiên 15%, ngôn ngữ 10%, ngày đi làm 10%. Bỏ tiêu chí JD không yêu cầu rồi quy về 100. Lương không tính vào điểm. Điểm chỉ để gợi ý, không tự loại ứng viên.',
          'Required skills 45%, level 20%, preferred skills 15%, language 10%, start date 10%. Criteria the JD does not ask for are dropped and the rest scaled to 100. Salary is not scored. Advisory only, it never rejects anyone.',
        )}
      </span>
    </span>
  );
}

const marks = { match: '✓', partial: '~', missing: '✗' };
// AI review of the CV against this application's JD.
export function FitReview({ c, j }) {
  const t = useT(),
    { tr } = useLanguage();
  const fit = c.fit?.job === j.id ? c.fit : scoreFit(c, j),
    // Ceiling numbers exist only in finance roles' data; others get the saved level only.
    pay = salaryCheck(c, j),
    check = c.payCheck?.screening;
  const label = {
    required: t('Kỹ năng bắt buộc', 'Required skills'),
    preferred: t('Kỹ năng ưu tiên', 'Preferred skills'),
    level: t('Kinh nghiệm, cấp bậc', 'Experience and level'),
    language: t('Ngôn ngữ', 'Language'),
    availability: t('Ngày có thể đi làm', 'Available from'),
  };
  const state = {
    match: t('Khớp', 'Match'),
    partial: t('Một phần', 'Partial'),
    missing: t('Thiếu', 'Missing'),
  };
  const say = (x) => t(x.vi, x.en);
  return (
    <section className="fitReview" aria-label={t('AI chấm CV so với JD', 'AI CV review')}>
      <header>
        <h3>{t('AI chấm CV so với JD', 'AI CV review')}</h3>
        <span className={fit.low ? 'fitScore big low' : 'fitScore big'}>{fit.score}%</span>
        <FitHint />
        {fit.low && <span className="tag pending">{t('Ít khớp', 'Weak match')}</span>}
        {fit.previous != null && fit.previous !== fit.score && (
          <span className="tag scheduled">
            {t('Điểm đã cập nhật theo JD mới', 'Score updated for the new JD')} {fit.previous}% → {fit.score}%
          </span>
        )}
      </header>
      {check && (
        <p className="payLevelRow">
          <span>{t('Lương mong muốn', 'Expected salary')}</span>
          <PayLevel level={check.level} />
          {j.budget && pay.want ? (
            <span className="payFigures">
              {pay.want} USD, {t('tối đa', 'ceiling')} {pay.cap} USD
            </span>
          ) : null}
        </p>
      )}
      <table className="fitTable">
        <thead>
          <tr>
            <th>{t('Tiêu chí', 'Criterion')}</th>
            <th>{t('Kết quả', 'Result')}</th>
            <th>{t('Căn cứ trong CV', 'CV evidence')}</th>
          </tr>
        </thead>
        <tbody>
          {fit.items.map((x) => (
            <tr key={x.key}>
              <td>{label[x.key]}</td>
              <td className={`nowrap fitMark ${x.state}`}>
                <span aria-hidden="true">{marks[x.state]}</span> {state[x.state]}
              </td>
              <td>{x.quote ? <q>{x.quote}</q> : x.detail.length ? x.detail.join(', ') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="fitNotes">
        {[
          [t('Điểm mạnh', 'Strengths'), fit.strengths],
          [t('Điểm yếu', 'Gaps'), fit.gaps],
          [t('Câu hỏi gợi ý khi phỏng vấn', 'Suggested interview questions'), fit.questions],
        ].map(([title, rows]) => (
          <div key={title}>
            <h4>{title}</h4>
            {rows.length ? (
              <ul>
                {rows.map((x) => (
                  <li key={x.en}>{say(x)}</li>
                ))}
              </ul>
            ) : (
              <p>{t('Chưa có', 'Nothing noted')}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// Internal transfer, declined offer and the HR, PM, Finance handover after a hire.
export function AfterHire({ d, c, j, write, manage }) {
  const t = useT(),
    { fmt } = useLanguage();
  const done = (x) => (x ? fmt(x) : t('Chưa xong', 'Not done'));
  const run = (msg, fn) => write(msg, (n) => fn(n), () => {});
  const steps = {
    hr: t('tiếp nhận nhân viên', 'onboarding'),
    pm: t('phân bổ vào dự án', 'project allocation'),
    finance: t('bắt đầu tính phí', 'billing start'),
  };
  const nextStep = c.handoff && handoffSteps.find((k) => !c.handoff[k]);
  const step = nextStep || 'hr';
  const mine = handoffOwners[step].filter((r) => d.access.has(r));
  const owners = {
    hr: t('TAM hoặc Recruiter', 'TAM or the Recruiter'),
    pm: t('Hiring Manager', 'the Hiring Manager'),
    finance: 'CPO',
  };
  return (
    <>
      {c.origin === 'Internal' && c.stage !== 'Hired' && (
        <section className="afterHire">
          <h3>{t('Điều chuyển nội bộ', 'Internal transfer')}</h3>
          <dl className="jobFacts factGrid">
            <div>
              <dt>{t('PM bên nhận', 'Receiving PM')}</dt>
              <dd>{done(c.transfer?.receiving)}</dd>
            </div>
            <div>
              <dt>{t('PM bên giao', 'Releasing PM')}</dt>
              <dd>{done(c.transfer?.releasing)}</dd>
            </div>
          </dl>
          {manage && j.gate === 'Approved' && (
            <div className="row">
              {!c.transfer?.receiving && (
                <button type="button" onClick={() => run('Receiving PM confirmed', (n) => confirmTransfer(n, c.id, 'receiving'))}>
                  {t('PM bên nhận xác nhận', 'Receiving PM confirms')}
                </button>
              )}
              {!c.transfer?.releasing && (
                <button type="button" onClick={() => run('Releasing PM confirmed', (n) => confirmTransfer(n, c.id, 'releasing'))}>
                  {t('PM bên giao xác nhận', 'Releasing PM confirms')}
                </button>
              )}
            </div>
          )}
        </section>
      )}
      {c.offer?.state === 'Declined' && c.stage === 'Offer' && manage && (
        <button
          type="button"
          onClick={() => run('Declined', (n) => declineToPool(n, c.id, c.offer.reason))}
        >
          {t('Đóng và đưa về Talent Pool', 'Close and keep in Talent Pool')}
        </button>
      )}
      {c.stage === 'Hired' && (
        <section className="afterHire">
          <h3>{t('Bàn giao sau khi nhận việc', 'Handover after hire')}</h3>
          <dl className="jobFacts factGrid">
            {handoffSteps.map((k) => (
              <div key={k}>
                <dt>{steps[k][0].toUpperCase() + steps[k].slice(1)}</dt>
                <dd>{done(c.handoff?.[k])}</dd>
              </div>
            ))}
          </dl>
          {(c.handoff ? nextStep : true) &&
            (mine.length ? (
              <button
                type="button"
                className="primary"
                onClick={() =>
                  run(steps[step], (n) => completeHandoff(n, c.id, step, mine))
                }
              >
                {t('Xác nhận', 'Confirm')} {steps[step]}
              </button>
            ) : (
              <p className="handoffWait">
                {t('Đang chờ ', 'Waiting for ') + owners[step] + t(' xác nhận.', ' to confirm.')}
              </p>
            ))}
        </section>
      )}
    </>
  );
}

const order = [
  'Attached',
  'Screening',
  'Interview V1',
  'Interview V2',
  'Interview V3',
  'Offer',
  'Hired',
  'Paused',
  ...outcomes,
];
// All applications on one job as a table, filtered by status.
export function JobPipeline({ d, j }) {
  const t = useT(),
    { tr, fmt } = useLanguage(),
    [status, setStatus] = useState('');
  const apps = d.candidates.filter((c) => c.job === j.id && !c.pool);
  if (!apps.length) return null;
  const rows = apps
    .filter((c) => (status ? stageKey(c) === status : !outcomes.includes(c.stage)))
    .sort((a, b) => order.indexOf(stageKey(a)) - order.indexOf(stageKey(b)));
  const count = (k) => apps.filter((c) => stageKey(c) === k).length;
  const active = apps.filter((c) => !outcomes.includes(c.stage)).length;
  return (
    <section className="jobPipeline">
      <div className="tools">
        <select
          className="filterSelect"
          aria-label={tr('Status')}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">
            {tr('Status')}: {t('Đang xử lý', 'In progress')} ({active})
          </option>
          {order.map((k) => (
            <option key={k} value={k} disabled={!count(k)}>
              {tr(k)} ({count(k)})
            </option>
          ))}
        </select>
      </div>
      <table className="fitTable pipelineTable">
        <thead>
          <tr>
            <th>{t('Ứng viên', 'Candidate')}</th>
            <th>{t('Nguồn', 'Source')}</th>
            <th>{t('Điểm AI', 'AI score')}</th>
            <th>{t('Trạng thái', 'Status')}</th>
            <th>{t('Ở bước từ', 'In stage since')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const fit = c.fit?.job === j.id ? c.fit : scoreFit(c, j);
            return (
              <tr key={c.id}>
                <td>
                  <button
                    type="button"
                    className="link"
                    onClick={() => d.nav('candidates', { modal: 'candidate', id: c.id })}
                  >
                    {c.name}
                  </button>
                </td>
                <td>{tr(c.origin || c.source)}</td>
                <td className="nowrap">
                  <span className={fit.low ? 'fitScore low' : 'fitScore'}>{fit.score}%</span>
                </td>
                <td className="nowrap">
                  <span className={`tag ${c.stage.toLowerCase()}`}>
                    {tr(stageKey(c))}
                  </span>
                </td>
                <td className="nowrap">{c.since ? fmt(c.since) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
