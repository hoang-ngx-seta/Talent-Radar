import {hiringGroups} from '../hiringGroups.js';
import {groupLabel} from '../hiringLimits.js';
import { marketReference } from '../governance.js';
import { returnedBy, seatOrder } from '../workflow.js';
import { FinanceReview } from './FinanceReview.jsx';
import { price } from '../approvalFinance.js';
import { optionName, proposedKind, sourcingOptions } from '../sourcingOptions.js';
import { flushSync } from 'react-dom';
import { DraftButton } from '../TA.jsx';
import React from 'react';
import { ArrowRight, Check, ChevronRight, CornerUpLeft } from 'lucide-react';
import { IntakePanel, submitHM } from './IntakePanel.jsx';
import { Economics, Decision, Candidates } from './Tables.jsx';
import { Dossier, Sourcing, RecruiterProposal } from './ReviewPanel.jsx';
import { delegates } from '../access.js';
import { requestApproval, scenario, proposal, reasons, talent } from '../decision.js';
import { matches, transition } from '../workflow.js';
import { date } from '../model.js';
import { saveIntake } from './submission.js';
const roles = ['hm', 'tam', 'cpo', 'ceo'];
const labels = {
  funded: 'Approved headcount',
  title: 'Position title',
  city: 'Work location',
  client: 'Project',
  skills: 'Required skills, separated by commas',
  inputRate: 'Client rate (USD/month, optional)',
  hmReason: 'Proposal rationale',
  reason: 'Proposal rationale',
  low: 'Proposed salary – min (USD)',
  high: 'Proposed salary – max (USD)',
  cost: 'Monthly cost per head (USD)',
  status: 'Budget source',
  cpoNote: 'CPO reason',
};
export function Editor({
  app,
  creating,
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
  save,
}) {
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const i = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].indexOf(j.gate),
    hm = i === 0,
    ta = i === 1,
    cpo = i === 2;
  const finance = app && (cpo || i === 3);
  const [days, setDays] = React.useState(7);
  const [page, changePage] = React.useState('finance');
  const [pane, setPane] = React.useState('request');
  const section = app?.financeSection || page;
  const select = app?.selectFinance || changePage;
  const patch = (o) => {
    set((prev) => ({ ...prev, ...(Object.hasOwn(o,'funded')?{seatIds:undefined}:{}), ...o }));
    warn('');
  };
  const onlyInternal = cpo && j.selected?.length > 0 && +v.funded === j.selected.length;
  const priced = finance && cpo ? price(db, j, v) : {};
  const values = cpo
    ? {
        ...v,
        cost: onlyInternal ? v.internalCost || v.cost : v.cost,
        ...priced,
        // TAM's lower bound stands unless the CPO approves less than it.
        ...(finance
          ? {
              approvedLow: Math.min(
                Number(v.approvedLow || j.low) || 1,
                ...(priced.costRows || []).map((row) => row.high).filter((n) => n > 0),
              ),
            }
          : {}),
        fallback: v.funded > (j.selected?.length || 0) && !!j.talentIds?.length && !!v.fallback,
      }
    : v;
  const draft = cpo
    ? { ...proposal(j, values), fallback: values.fallback }
    : i === 3
      ? { ...seatOrder(j, v.seatIds), funded: Number(v.funded) }
      : j;
  const pool = app ? app.talentMatches(j) : talent(db, j),
    staff = matches(db, j);
  const f = scenario(draft),
    flags = cpo || i === 3 ? reasons(db, draft) : [],
    outside = f.outside;
  // A missing cost has to be filled in first; it is not a reason to involve the CEO.
  const route = cpo ? requestApproval(db, draft, v.oppose).route : null;
  const needsCEO = route === 'ceo';
  const unpriced =
    cpo &&
    (!(draft.monthly > 0 || j.investmentBudget > 0 || j.contractValue > 0) ||
      (outside > 0 && !(draft.budget > 0)));
  const reviewers =
    hm || (i === 3 && app)
      ? []
      : delegates(db, j).filter(
          (u) => u.id !== (j.delegate?.id || ['hiring_manager', 'ta_manager', 'cpo', 'ceo'][i]),
        );

  function check(k, label, opts = {}) {
    return (
      <label className="pick">
        <input
          name={k}
          type="checkbox"
          aria-label={
            app && k === 'reviewed' ? l.tr('I reviewed internal availability') : undefined
          }
          checked={!!v[k]}
          onChange={(e) => patch({ [k]: e.target.checked })}
          {...opts}
        />
        {label}
      </label>
    );
  }
  const field = (k, label, type = 'text', opts = {}) => {
    const props = {
      name: k === 'inputRate' ? 'monthly' : k,
      'aria-label': app && labels[k] ? l.tr(labels[k]) : undefined,
      required: true,
      value: v[k] ?? '',
      onChange: (e) => patch({ [k]: e.target.value }),
      ...opts,
    };
    return (
      <label>
        {label}
        {Array.isArray(type) ? (
          <select {...props}>
            {app && ['client', 'city'].includes(k) && (
              <option value="">
                {l.tr(k === 'client' ? 'Choose a project' : 'Work location')}
              </option>
            )}
            {type.map((x) => (
              <option key={x} value={x}>
                {l.tr(x)}
              </option>
            ))}
          </select>
        ) : type === 'area' ? (
          <textarea rows={3} {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    );
  };
  // An approver who picks another staffing option does not approve: the request goes back.
  const base = finance ? proposedKind(j, f.count) : null;
  const other =
    finance &&
    v.option &&
    v.option !== base &&
    sourcingOptions({
      db,
      j,
      count: f.count,
      staff,
      f,
      overhead: Number(draft.overhead ?? db.rules?.overhead ?? 20),
      salary: Number(draft.budget || j.high) || 0,
      rate: Number(draft.monthly) || 0,
    }).some((o) => o.kind === v.option && !o.blocked);
  const sendBack = () => {
    act('return');
    write(
      t(
        `Chọn phương án ${optionName(v.option, t)}, ${f.count} người. Chọn lại người theo phương án này.`,
        `Chosen option: ${optionName(v.option, t)}, ${f.count} people. Pick the people again for this option.`,
      ),
    );
  };
  const backLabel = cpo
    ? t('Trả về TAM chọn lại người', 'Return to TAM to pick people')
    : t('Trả về CPO', 'Return to CPO');
  const common = {
    unpriced,
    db,
    j,
    v,
    t,
    l,
    f,
    draft,
    flags,
    needsCEO,
    ta,
    cpo,
    field,
    patch,
    check,
    busy,
    wait,
    today: date(),
    app,
    action,
    act,
  };
  const primary = hm
    ? t('Gửi TAM', 'Send to TAM')
    : ta
      ? t('Trình CPO', 'Submit to CPO')
      : cpo
        ? needsCEO ? t('Trình CEO', 'Submit to CEO') : t('Duyệt yêu cầu', 'Approve request')
        : t('Phê duyệt', 'Approve');

  function submit(e) {
    e.preventDefault();
    if (finance && !action && section !== 'finance') {
      flushSync(() => select('finance'));
      e.currentTarget.reportValidity();
      return;
    }
    try {
      const fullApproval =
        app &&
        i === 3 &&
        !j.rejectedPlans?.[+v.funded] &&
        e.nativeEvent.submitter?.name === 'approveFull';
      if (i === 3 && !action && !fullApproval) return;
      save((next, x) => {
        if (x.gate !== j.gate) throw Error('Record changed or unavailable. Refresh and review.');
        if (action && action !== 'approvePlan' && !note.trim()) throw Error('Reason required');
        if (busy || v.pending)
          throw Error(
            t(
              'Hãy áp dụng hoặc hủy JD trước khi gửi.',
              'Apply or cancel the JD before submitting.',
            ),
          );
        const actor = app?.access.user?.name || app?.role || j.delegate?.name || j.gate;
        if (!action && ta && !v.reviewed)
          throw Error(
            t('Cần kiểm tra nhân sự nội bộ trước.', 'Review internal availability first.'),
          );
        if (action === 'approvePlan' || action === 'rejectPlan') {
          const n = Number(v.funded),
            min = Math.max(1, j.selected.length);
          if (i !== 3 || !Number.isInteger(n) || n < min || n > j.qty || j.rejectedPlans?.[n])
            throw Error('Outside funded headcount.');
          const reject = action === 'rejectPlan';
          x.history = [
            ...(x.history || []),
            {
              role: j.gate,
              actor,
              gate: j.gate,
              time: Date.now(),
              reason:
                (reject ? t('Từ chối', 'Decline') : t('Duyệt', 'Approve')) +
                ' / ' +
                n +
                (reject ? ' / ' + note.trim() : ''),
            },
          ];
          if (reject) {
            x.rejectedPlans = { ...j.rejectedPlans, [n]: note.trim() };
            if (Object.keys(x.rejectedPlans).length < j.qty - min + 1) {
              let nextCount = j.qty;
              while (x.rejectedPlans[nextCount]) nextCount--;
              return nextCount;
            }
            transition(next, j.id, j.gate, {
              decision: 'decline',
              reason: Object.entries(x.rejectedPlans)
                .map(([qty, text]) => qty + ' / ' + text)
                .join(' / '),
              actor,
            });
          } else
            transition(next, j.id, j.gate, {
              funded: n,
              actor,
              reserveMode: v.reserveMode,
              reserveAmount: v.reserveAmount,
              reserveSeats: v.reserveSeats,
              seatIds: v.seatIds,
              ceoReason: v.ceoReason,
              remainder: v.remainder,
              deferUntil: v.deferUntil,
              partialReason: v.partialReason,
            });
        } else if (action === 'assign') {
          const u = reviewers.find((u) => u.id === reviewer);
          if (!u) throw Error(t('Chọn người duyệt', 'Choose a reviewer'));
          x.delegate = {
            id: u.id,
            name: u.name,
            by: app?.access.identity || actor,
            job: j.id,
            until: Date.now() + days * 86400000,
          };
          x.history = [
            ...(x.history || []),
            {
              role: j.gate,
              actor,
              gate: j.gate,
              time: Date.now(),
              assignment: true,
              reason: u.name + ' / ' + note,
            },
          ];
        } else if (hm) {
          if (app) saveIntake(next, x, v, t, app, creating);
          else submitHM(next, x, v, t);
        } else {
          if (action === 'return' && other)
            x.askedOption = { kind: v.option, count: f.count, by: cpo ? 'CPO' : 'CEO' };
          else if (finance && !action) delete x.askedOption;
          transition(
            next,
            j.id,
            j.gate,
            action
              ? { decision: action, reason: note, actor, count: v.revisedCount, pct: v.revisedPct }
              : i === 3
                ? {
                    funded: Number(v.funded),
                    actor,
                    reserveMode: v.reserveMode,
                    reserveAmount: v.reserveAmount,
                    reserveSeats: v.reserveSeats,
                    seatIds: v.seatIds,
                    identity:app?.access.identity,
                    ceoReason: v.ceoReason,
                    remainder: v.remainder,
                    deferUntil: v.deferUntil,
                    partialReason: v.partialReason,
                  }
                : { ...values, actor, identity: app?.access.identity },
          );
        }
        if (ta && x.gate === 'CPO') x.marketReference = marketReference(next, x) || null;
        if ((cpo && !action) || x.gate === 'Approved') delete x.rejectedPlans;
        if (x.gate === 'Approved') {
          const remainder = next.jobs.find((other) => other.parent === x.id);
          if (remainder) delete remainder.rejectedPlans;
        }
      });
    } catch (err) {
      warn(l.tr(err.message));
    }
  }
  return (
    <form
      onInvalidCapture={(e) => {
        if (finance && !action) {
          // Say what is wrong in our own words, at the field, not in a browser bubble.
          e.preventDefault();
          const el = e.target;
          el.setAttribute('aria-invalid', 'true');
          el.addEventListener('input', () => el.removeAttribute('aria-invalid'), { once: true });
          if (el === e.currentTarget.querySelector(':invalid')) {
            const name = el.getAttribute('aria-label') || el.labels?.[0]?.textContent || '';
            const s = el.validity;
            warn(
              s.valueMissing
                ? t(`Chưa nhập ${name}.`, `${name} is missing.`)
                : s.rangeOverflow
                  ? t(
                      `${name} không được lớn hơn ${el.max}.`,
                      `${name} cannot be more than ${el.max}.`,
                    )
                  : s.rangeUnderflow
                    ? t(
                        `${name} không được nhỏ hơn ${el.min}.`,
                        `${name} cannot be less than ${el.min}.`,
                      )
                    : t(`Kiểm tra lại ${name}.`, `Check ${name}.`),
            );
            el.focus();
            el.scrollIntoView?.({ block: 'center' });
          }
        }
        if (ta && !action) {
          const first = e.currentTarget.querySelector(
            'input:invalid,select:invalid,textarea:invalid',
          );
          if (first === e.target) {
            const issue = {
              owner: 'Choose a recruiter.',
              low: 'Check the salary range.',
              high: 'Check the salary range.',
              targetDate: 'Check the target date.',
              reason: 'Reason required',
            }[first.name];
            warn(
              first.name === 'reviewed'
                ? t('Cần kiểm tra nhân sự nội bộ trước.', 'Review internal availability first.')
                : l.tr(issue || first.validationMessage),
            );
            // Open the tab that holds the field, then put the cursor in it.
            const home = first.closest('.reviewProposal, .reviewReason')
              ? 'proposal'
              : first.closest('.sourcing')
                ? 'people'
                : null;
            if (home && app) flushSync(() => setPane(home));
            first.setAttribute('aria-invalid', 'true');
            first.addEventListener(
              first.tagName === 'SELECT' ? 'change' : 'input',
              () => first.removeAttribute('aria-invalid'),
              { once: true },
            );
            first.focus?.();
            first.scrollIntoView?.({ block: 'center' });
          }
          // Our own message replaces the browser bubble.
          e.preventDefault();
        }
        let el = e.target.closest('details');
        while (el) {
          el.open = true;
          el = el.parentElement.closest('details');
        }
      }}
      onSubmit={submit}
      noValidate={!!action}
    >
      {j.holdUntil && j.holdUntil <= Date.now() && (
        <p role="alert">
          {t(
            'Hết hạn giữ người. Cần TAM xác nhận lại.',
            'Hold expired. TA must reconfirm availability.',
          )}
        </p>
      )}
      {hm && j.reason && (
        <label>
          {t('Đề nghị trình bất đồng lên CPO', 'Escalate disagreement to CPO')}
          <textarea value={v.dispute || ''} onChange={(e) => patch({ dispute: e.target.value })} />
        </label>
      )}
      {ta && j.dispute && <p className="notice">HM / {j.dispute}</p>}
      {!action && i === 3 && (
        <section className="widePanel">
          <strong>
            CPO / {j.recommendation?.opposed ? t('Không đồng ý', 'Opposed') : j.funded} /{' '}
            {j.cpoNote}
          </strong>
          {!action && j.seatPlan?.length > 1 && (() => {
            const groups=hiringGroups({...j,funded:j.seatPlan.length});
            if(groups.length<2)return null;
            const selected=v.seatIds || j.seatPlan.slice(0,+v.funded).map(x=>x.id);
            const required=j.selected.length+(j.talentIds?.length||0);
            return <details className="seatPicker">
              <summary>{t('Số người duyệt theo nhóm','Approved headcount by group')} · {v.funded}/{j.qty}</summary>
              {groups.map(g=>{
                const ids=g.members.map(n=>j.seatPlan[n-1].id);
                const minimum=g.members.filter(n=>n<=required).length;
                return <label key={ids[0]}>{groupLabel(g,l.lang==='vi')}
                  <input type="number" min={minimum} max={ids.length}
                    value={ids.filter(id=>selected.includes(id)).length}
                    onChange={e=>{
                      const count=e.target.valueAsNumber;
                      if(!Number.isInteger(count)||count<minimum||count>ids.length)return;
                      const next=[...selected.filter(id=>!ids.includes(id)),...ids.slice(0,count)];
                      if(next.length)patch({seatIds:next,funded:next.length});
                    }}/>
                </label>;
              })}
            </details>;
          })()}
          {!!j.selected.length && (
            <details>
              <summary>{t('Dự phòng khi điều chuyển thất bại', 'Transfer fallback')}</summary>
              <label>
                {t('Dự phòng', 'Contingency')}
                <select
                  onChange={(e) => patch({ reserveMode: e.target.value })}
                  value={v.reserveMode || ''}
                >
                  <option value="">—</option>
                  <option value="reserved">
                    {t('Giữ ngân sách 30 ngày', 'Reserve for 30 days')}
                  </option>
                  <option value="conditional">
                    {t('Có điều kiện 60 ngày', 'Conditional for 60 days')}
                  </option>
                </select>
              </label>
              {v.reserveMode && (
                <>
                  {field(
                    'reserveAmount',
                    t('Ngân sách dự phòng tháng (USD)', 'Monthly contingency (USD)'),
                    'number',
                    { min: 1 },
                  )}
                  {field('reserveSeats', t('Số suất dự phòng', 'Fallback seats'), 'number', {
                    min: 1,
                    max: j.selected.length,
                  })}
                </>
              )}
            </details>
          )}
          {field(
            'ceoReason',
            t('Giải trình của CEO khi có ngoại lệ', 'CEO rationale for exceptions'),
            'area',
            { required: false },
          )}
        </section>
      )}
      {!action &&
        cpo &&
        !finance &&
        check('oppose', t('Không đồng ý và trình CEO', 'Oppose and submit to CEO'))}
      {!action && (cpo || i === 3) && +v.funded < j.qty && (
        <section className="widePanel">
          {field('remainder', t('Xử lý phần dư', 'Remaining positions'), [
            '',
            'TA Manager',
            'Hiring Manager',
            'Deferred',
            'Declined',
          ])}
          {v.remainder === 'Deferred' && field('deferUntil', t('Hoãn đến', 'Defer until'), 'date')}
          {field('partialReason', t('Lý do duyệt một phần', 'Partial approval reason'))}
        </section>
      )}
      {finance ? (
        <FinanceReview common={{ ...common, staff, pool }} section={section} select={select} />
      ) : (
        <>
          {app && ta && (
            <div className="reviewShortcuts jobTabs" role="tablist">
              {[
                ['request', t('Yêu cầu', 'Request')],
                ['people', t('Nhân sự', 'People')],
                ['proposal', t('Đề xuất', 'Proposal')],
              ].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  role="tab"
                  aria-selected={pane === id}
                  tabIndex={pane === id ? 0 : -1}
                  onClick={() => setPane(id)}
                >
                  {label}
                </button>
              ))}
              {app.discardEdit && (
                <button type="button" className="discardReview" onClick={app.discardEdit}>
                  {t('Bỏ thay đổi', 'Discard edits')}
                </button>
              )}
            </div>
          )}
          <article data-pane={app && ta ? pane : undefined}>
            {app && !hm ? (
              <div className="reviewTitle">
                <h1>{j.title}</h1>
              </div>
            ) : (
              <>
                {' '}
                <div className="steps">
                  {roles.map((r, n) => (
                    <React.Fragment key={r}>
                      <span className={i === n ? 'current' : ''}>
                        {n < i && <Check size={13} />}
                        {app
                          ? [
                              t('Quản lý bộ phận', 'Hiring Manager'),
                              t('Quản lý tuyển dụng', 'TA Manager'),
                              'CPO',
                              'CEO',
                            ][n]
                          : r.toUpperCase()}
                      </span>
                      {n < 3 && <ChevronRight size={14} />}
                    </React.Fragment>
                  ))}
                </div>
                <h1>
                  {
                    [
                      app && !creating
                        ? t('Cập nhật yêu cầu', 'Revise request')
                        : t('Tạo yêu cầu tuyển dụng', 'Create staffing request'),
                      t('Đề xuất nhân sự', 'Propose staffing'),
                      t('Thẩm định ngân sách', 'Review budget'),
                      t('Duyệt đề xuất', 'CEO review'),
                    ][i]
                  }
                </h1>
              </>
            )}
            {j.reason && (
              <dl className="jobFacts returnNote">
                <div>
                  <dt>
                    {returnedBy(j)
                      ? t(`Lý do ${returnedBy(j)} trả về`, `Why ${returnedBy(j)} returned it`)
                      : j.gate === 'Hiring Manager' && j.history?.length
                        ? t('Lý do TAM trả về', 'Why TAM returned it')
                        : t('Lý do', 'Reason')}
                  </dt>
                  <dd>{j.reason}</dd>
                </div>
              </dl>
            )}
            {j.delegate && (
              <p className="summary">
                {t('Người duyệt', 'Reviewer')} {j.delegate.name}
              </p>
            )}
            {!app && !hm && <h2>{j.title}</h2>}
            {ta && <RecruiterProposal {...common} />}
            {!hm && <Dossier {...common} staff={staff} pool={pool} />}
            <div className={ta ? 'grid sourcing' : 'grid'}>
              {hm ? (
                <IntakePanel {...common} />
              ) : ta ? (
                <Sourcing {...common} staff={staff} pool={pool} />
              ) : (
                <>
                  {cpo && (
                    <section className="widePanel">
                      <Candidates {...common} staff={staff} pool={pool} mode="cpo" />
                    </section>
                  )}
                  {i === 3 && (
                    <section className="widePanel reviewPlans">
                      <h2>{t('So sánh phương án', 'Compare decisions')}</h2>
                      <Decision {...common} />
                    </section>
                  )}
                  <div className={cpo ? 'financeSlot' : 'widePanel'}>
                    <Economics {...common} />
                  </div>
                  {cpo && (
                    <section className="reviewBudget">
                      <h2>{t('Ngân sách', 'Budget')}</h2>
                      <div className="pair">
                        {field('funded', t('Số người được duyệt', 'Approved headcount'), 'number', {
                          min: Math.max(1, f.internal),
                          max: j.qty,
                        })}
                        {cpo && (
                          <>
                            {outside > 0 && (
                              <>
                                {field(
                                  'approvedLow',
                                  t('Lương offer được duyệt – từ', 'Approved salary – min'),
                                  'number',
                                  {
                                    min: 1,
                                  },
                                )}
                                {field(
                                  'budget',
                                  t('Lương offer được duyệt – đến', 'Approved salary – max'),
                                  'number',
                                  {
                                    min: v.approvedLow,
                                  },
                                )}
                              </>
                            )}
                            {field(
                              onlyInternal ? 'internalCost' : 'cost',
                              t('Chi phí mỗi người / tháng', 'Monthly cost per head'),
                              'number',
                              { min: 1 },
                            )}
                            {!!f.internal &&
                              !!outside &&
                              field(
                                'internalCost',
                                t(
                                  'Chi phí mỗi người nội bộ / tháng',
                                  'Monthly cost per internal head',
                                ),
                                'number',
                                { min: 1, required: false },
                              )}
                            {field(
                              'delayDays',
                              t('Số ngày làm việc trễ', 'Delay in working days'),
                              'number',
                              { min: 0, max: 365, required: false },
                            )}
                            {field('monthly', t('Giá bán cho khách', 'Client rate'), 'number', {
                              required: false,
                              step: 'any',
                              disabled: app && app.access.field('rate') !== 2,
                              min: 0.01,
                            })}
                            {field('status', t('Nguồn ngân sách', 'Budget source'), [
                              'Budgeted',
                              'Unbudgeted',
                            ])}
                          </>
                        )}
                      </div>
                      {cpo && unpriced && (
                        <div className="finWarning" role="alert">
                          {l.tr('Enter the client rate and salary before approving.')}
                        </div>
                      )}
                      {cpo &&
                        f.pool > 0 &&
                        check(
                          'fallback',
                          l.tr('Allow external sourcing if Talent Pool falls through'),
                        )}
                      {cpo &&
                        field('cpoNote', t('Lý do của CPO', 'CPO reason'), 'area', {
                          required: v.oppose || f.margin == null || f.margin < 35,
                        })}
                    </section>
                  )}
                </>
              )}
            </div>
          </article>
        </>
      )}
      <footer>
        {error && <div role="alert">{error}</div>}
        {action ? (
          <>
            <strong>
              {
                {
                  approvePlan: t('Duyệt ', 'Approve ') + v.funded + t(' vị trí', ' positions'),
                  rejectPlan:
                    t('Từ chối ', 'Decline ') +
                    v.funded +
                    t(' vị trí', ' positions') +
                    (Object.keys(j.rejectedPlans || {}).length ===
                    j.qty - Math.max(1, j.selected?.length || 0)
                      ? t(' / Sẽ từ chối toàn bộ yêu cầu', ' / This declines the entire request')
                      : ''),
                  reshape: t('Đề xuất cùng FTE', 'Propose same FTE'),
                  returnHM: t('Trả về HM', 'Return to HM'),
                  return: t('Trả về', 'Return to') + ' ' + (cpo ? 'TAM' : 'CPO'),
                  returnTA: 'TAM',
                  decline: t('Từ chối', 'Decline'),
                  assign: t('Giao người khác duyệt', 'Assign review'),
                }[action]
              }
            </strong>
            {action === 'assign' && (
              <select
                aria-label={t('Người duyệt', 'Reviewer')}
                value={reviewer}
                onChange={(e) => assign(e.target.value)}
              >
                <option value="">{t('Chọn người duyệt', 'Choose reviewer')}</option>
                {reviewers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            )}
            {action === 'assign' && (
              <label>
                {t('Thời hạn ủy quyền (ngày)', 'Delegation period (days)')}
                <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
                  {[1, 3, 7, 14, 30].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            )}
            {ta && action === 'reshape' && (
              <div className="pair">
                {field('revisedCount', t('Số người đề xuất', 'Proposed headcount'), 'number', {
                  min: 1,
                })}
                {field(
                  'revisedPct',
                  t('Phân bổ mỗi người (%)', 'Effort per person (%)'),
                  'number',
                  { min: 1, max: 100 },
                )}
                <small>{(j.qty * (j.requiredPct ?? 100)) / 100} FTE</small>
              </div>
            )}
            {ta && action === 'returnHM' && (
              <span>
                {t(
                  'Ghi rõ những thay đổi về mô tả công việc, cấp bậc hoặc kinh nghiệm cần quản lý bộ phận xác nhận',
                  'List any changes to the job description, level or experience requirements for the hiring manager to confirm',
                )}
              </span>
            )}
            {action !== 'approvePlan' && (
              <input
                required
                autoFocus={!document.activeElement?.closest?.('.reviewRail')}
                aria-label={
                  ta && action === 'returnHM'
                    ? t(
                        'Lý do và đề xuất thay đổi JD, cấp bậc hoặc kinh nghiệm',
                        'Reason and recommended JD, level or experience changes',
                      )
                    : undefined
                }
                placeholder={t('Nhập lý do', 'Enter reason')}
                value={note}
                onChange={(e) => write(e.target.value)}
              />
            )}
            <button
              type="button"
              onClick={() => {
                act('');
                write('');
                assign('');
                warn('');
              }}
            >
              {t('Hủy', 'Cancel')}
            </button>
            <button type="submit" className="primary">
              {t('Xác nhận', 'Confirm')}
            </button>
          </>
        ) : (
          <>
            {i === 3 && finance && (
              <button type="button" className="reject" onClick={() => act('decline')}>
                {t('Từ chối', 'Decline')}
              </button>
            )}
            {finance ? (
              <>
                {reviewers.length > 0 && (
                  <button type="button" onClick={() => act('assign')}>
                    {t('Giao người khác duyệt', 'Assign review')}
                  </button>
                )}
                {j.requesterId ? (
                  <select
                    aria-label={t('Trả về', 'Return to')}
                    value=""
                    onChange={(e) => act(e.target.value)}
                  >
                    <option value="" disabled>
                      {t('Trả về', 'Return to')}
                    </option>
                    <option value="returnHM">HM</option>
                    {!cpo && <option value="returnTA">TAM</option>}
                    <option value="return">{cpo ? 'TAM' : 'CPO'}</option>
                  </select>
                ) : (
                  <button type="button" onClick={() => act('return')}>
                    {t('Trả về', 'Return to')} {cpo ? 'TAM' : 'CPO'}
                  </button>
                )}
                {!cpo && other && section === 'finance' && (
                  <button type="button" className="primary" onClick={sendBack}>
                    {backLabel}
                    <ArrowRight size={16} />
                  </button>
                )}
                {!cpo && !(other && section === 'finance') && (
                  <button
                    type="submit"
                    name="approveFull"
                    className="primary"
                    aria-label={
                      l.lang === 'en' && section === 'finance' && +v.funded === j.qty
                        ? 'Approve position'
                        : undefined
                    }
                  >
                    {section !== 'finance'
                      ? t('Xem quyết định', 'Go to decision')
                      : t(
                          `Duyệt ${v.funded} người`,
                          `Approve ${v.funded} ${+v.funded === 1 ? 'person' : 'people'}`,
                        )}
                    <ArrowRight size={16} />
                  </button>
                )}
              </>
            ) : (
              <>
                {' '}
                {reviewers.length > 0 && (
                  <button type="button" onClick={() => act('assign')}>
                    {t('Giao người khác duyệt', 'Assign review')}
                  </button>
                )}
                {ta && app && <DraftButton {...common} />}
                {ta && j.requesterId && (
                  <button type="button" onClick={() => act('reshape')}>
                    {t('Đề xuất cùng FTE', 'Propose same FTE')}
                  </button>
                )}
                {(cpo || ta) && j.requesterId && (
                  <button type="button" onClick={() => act('returnHM')}>
                    {t('Trả về HM', 'Return to HM')}
                  </button>
                )}
                {(cpo || i === 3) && (
                  <button type="button" onClick={() => act('return')}>
                    <CornerUpLeft size={15} />
                    {t('Trả về', 'Return to')} {cpo ? 'TAM' : 'CPO'}
                  </button>
                )}
              </>
            )}
            {cpo && other && section === 'finance' && (
              <button type="button" className="primary" onClick={sendBack}>
                {backLabel}
                <ArrowRight size={16} />
              </button>
            )}
            {i !== 3 && !(cpo && other && section === 'finance') && (
              <button
                type="submit"
                disabled={busy || !!v.pending || (route === 'blocked' && section === 'finance') || (unpriced && (!finance || section === 'finance'))}
                className="primary"
                aria-label={
                  app && l.lang === 'en'
                    ? finance && section !== 'finance'
                      ? 'Go to decision'
                      : hm
                        ? 'Send to TA Manager'
                        : ta
                          ? 'Send to CPO'
                          : needsCEO ? 'Send to CEO' : 'Approve request'
                    : undefined
                }
              >
                {finance && section !== 'finance'
                  ? t('Xem quyết định', 'Go to decision')
                  : app && hm
                    ? l.tr('Send to TA Manager')
                    : primary}
                <ArrowRight size={16} />
              </button>
            )}
          </>
        )}
      </footer>
    </form>
  );
}
