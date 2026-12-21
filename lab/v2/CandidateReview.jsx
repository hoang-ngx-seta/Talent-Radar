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
    interviews: t('Phỏng vấn', 'Interviews'),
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
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const i = shown.findIndex(([key]) => key === id);
                const n =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? shown.length - 1
                      : (i + (e.key === 'ArrowLeft' ? -1 : 1) + shown.length) % shown.length;
                set(shown[n][0]);
                e.currentTarget.parentElement.children[n].focus();
              }}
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

export function FitReview({ c, j }) {
  const t = useT();
  const { fullDate, locale } = useLanguage();
  const fit = c.fit?.version === 2 && c.fit.job === j.id ? c.fit : scoreFit(c, j);
  const check = c.payCheck?.screening, pay = salaryCheck(c,j);
  const total = fit.items.reduce((sum,x)=>sum+x.weight,0);
  const points = n => n.toLocaleString(locale,{maximumFractionDigits:1});
  const unknown = t('Chưa xác minh','Unverified');
  const label = {
    required: t('Kỹ năng bắt buộc', 'Required skills'),
    preferred: t('Kỹ năng ưu tiên', 'Preferred skills'),
    level: t('Kinh nghiệm, cấp bậc', 'Experience and level'),
    language: t('Ngôn ngữ', 'Language'),
    availability: t('Ngày có thể đi làm', 'Available from'),
  };
  const say = x => t(x.vi,x.en);
  const level = n => n ? t('Cấp ','Level ') + n + '/5' : unknown;
  const rows = fit.items.flatMap(item => {
    const part = item.weight * 100 / total;
    if (item.rows) return item.rows.map(x => {
      const why = !x.found ? t('Chưa thấy trong hồ sơ','Not listed in the profile')
        : !x.min ? t('JD không yêu cầu cấp độ','No level required')
        : !x.level ? t('Chưa có căn cứ về cấp độ','No level evidence')
        : x.ratio === 1 ? t('Đạt mức yêu cầu','Meets required level')
        : t('Thấp hơn yêu cầu','Below required level');
      return {name:x.skill, group:label[item.key], target:x.min ? level(x.min) : t('Có kỹ năng','Listed'),
        actual:!x.found ? '—' : !x.min && !x.level ? t('Có trong hồ sơ','Listed in profile') : level(x.level), why, quote:x.quote, ratio:x.ratio, max:part/item.rows.length};
    });
    const available = item.key === 'availability';
    const grade = item.key === 'level';
    const show = x => Array.isArray(x) ? x.join(', ') : x;
    const target = available ? fullDate(j.startDate || j.due) : grade ? j.grade || j.seniority : show(j.languages);
    const actual = available ? c.available && fullDate(c.available) : grade ? c.seniority : show(c.languages);
    const why = !actual || item.confirmed === false ? t('Thiếu thông tin trong hồ sơ','Missing from profile')
      : item.ratio === 1 ? t('Đạt yêu cầu','Meets requirement')
      : available ? (item.ratio ? t('Trễ tối đa 14 ngày','Up to 14 days late') : t('Trễ hơn 14 ngày','Over 14 days late'))
      : grade ? t('Thấp hơn cấp bậc yêu cầu','Below requested grade') : t('Chưa đủ ngôn ngữ yêu cầu','Missing requested languages');
    return {name:label[item.key],target,actual:actual || unknown,why,quote:available ? '' : item.quote,
      ratio:item.ratio,max:part};
  });
  return <section className="fitReview" aria-label={t('AI chấm CV so với JD','AI CV review')}>
    <div className="reviewTitle"><h3>{t('AI chấm CV so với JD','AI CV review')}</h3><FitHint /></div>
    <table className="reviewGrid scoreGrid">
      <thead>
        <tr className="scoreTotal"><th colSpan="3">{t('Điểm tổng','Total score')}
          {fit.low && <span className="tag pending">{t('Ít khớp','Weak match')}</span>}
          {fit.previous != null && fit.previous !== fit.score && <small>{t('Trước đó ','Previously ')}{fit.previous}%</small>}
        </th><td><span className={fit.low?'fitScore big low':'fitScore big'}>{fit.score}%</span></td></tr>
        <tr><th>{t('Tiêu chí','Criterion')}</th><th>{t('Yêu cầu JD','JD requirement')}</th>
          <th>{t('Hồ sơ và căn cứ','Profile and evidence')}</th><th>{t('Điểm','Points')}</th></tr>
      </thead>
      <tbody>{rows.map((r,i)=><tr key={i}>
        <th scope="row">{r.name}{r.group && <small>{r.group}</small>}</th>
        <td>{r.target}</td>
        <td>{r.actual}<small>{r.why}</small>{r.quote && <q>{r.quote}</q>}</td>
        <td><b>{points(r.max*r.ratio)}</b> / {points(r.max)}</td>
      </tr>)}</tbody>
    </table>
    <small>{t('Mỗi nhóm chia đều điểm cho từng kỹ năng. Điểm theo cấp độ = mức có / mức cần, tối đa 100%. Chưa xác minh mức yêu cầu tạm tính 0.',
      'Skills share each group’s points equally. Level credit is achieved level divided by required level, capped at 100%. Unverified requirements receive zero for now.')}</small>
    <table className="reviewGrid reviewNotes"><tbody>
      {[[t('Điểm mạnh','Strengths'),fit.strengths],
        [t('Điểm cần cải thiện hoặc xác minh','Areas to improve or verify'),fit.gaps],
        [t('Câu hỏi phỏng vấn','Interview questions'),fit.questions]].map(([title,items])=>
        <tr key={title}><th scope="row">{title}</th><td>{items.length ? items.map(x=><div key={x.en}>{say(x)}</div>) :
          t('Chưa ghi nhận','None noted')}</td></tr>)}
      {check && <tr><th scope="row">{t('Lương mong muốn','Expected salary')}</th><td>
        <PayLevel level={check.level}/>{j.budget && pay.want ? ` ${pay.want} USD · ${t('Tối đa','Ceiling')} ${pay.cap} USD` : null}
      </td></tr>}
    </tbody></table>
  </section>;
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
            const fit = c.fit?.version === 2 && c.fit.job === j.id ? c.fit : scoreFit(c, j);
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
