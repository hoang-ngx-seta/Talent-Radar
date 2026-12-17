import { Alignment, usd } from './Approval.jsx';
import { DraftButton } from '../TA.jsx';
import React from 'react';
import { ArrowRight, Check, ChevronRight, CornerUpLeft } from 'lucide-react';
import { IntakePanel, submitHM } from './IntakePanel.jsx';
import { Economics, Decision, Candidates } from './Tables.jsx';
import { Dossier, Sourcing } from './ReviewPanel.jsx';
import { delegates } from '../access.js';
import { scenario, proposal, reasons, talent } from '../decision.js';
import { matches, transition } from '../workflow.js';
import { date } from '../model.js';
import { saveIntake } from './submission.js';
const roles = ['hm', 'tam', 'cpo', 'ceo'];
const labels = {
  funded: 'Funded seats',
  title: 'Position title',
  city: 'Work location',
  client: 'Project',
  skills: 'Required skills, separated by commas',
  inputRate: 'Monthly selling rate (USD, optional)',
  hmReason: 'Proposal rationale',
  reason: 'Proposal rationale',
  low: 'Minimum monthly salary (USD)',
  high: 'Maximum monthly salary (USD)',
  cost: 'Monthly cost per person (USD)',
  status: 'Budget status',
  cpoNote: 'CPO rationale',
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
  const patch = (o) => {
    set((prev) => ({ ...prev, ...o }));
    warn('');
  };
  const onlyInternal = cpo && j.selected?.length > 0 && +v.funded === j.selected.length;
  const values = cpo
    ? {
        ...v,
        cost: onlyInternal ? v.internalCost || v.cost : v.cost,
        fallback: v.funded > (j.selected?.length || 0) && !!j.talentIds?.length && !!v.fallback,
      }
    : v;
  const draft = cpo
    ? { ...proposal(j, values), fallback: values.fallback }
    : i === 3
      ? { ...j, funded: Number(v.funded) }
      : j;
  const f = scenario(draft),
    flags = cpo || i === 3 ? reasons(db, draft) : [],
    outside = f.outside;
  const reviewers = hm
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
  const common = {
    db,
    j,
    v,
    t,
    l,
    f,
    draft,
    flags,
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
      : cpo && flags.length
        ? t('Trình CEO', 'Submit to CEO')
        : t('Phê duyệt', 'Approve');
  const pool = app ? app.talentMatches(j) : talent(db, j),
    staff = matches(db, j);

  function submit(e) {
    e.preventDefault();
    try {
      const fullApproval =
        app &&
        i === 3 &&
        +v.funded === j.funded &&
        !j.rejectedPlans?.[j.funded] &&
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
          throw Error(t('Cần rà soát nguồn lực nội bộ.', 'Review internal availability first.'));
        if (action === 'approvePlan' || action === 'rejectPlan') {
          const n = Number(v.funded),
            min = Math.max(1, j.selected.length);
          if (i !== 3 || !Number.isInteger(n) || n < min || n > j.funded || j.rejectedPlans?.[n])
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
            if (Object.keys(x.rejectedPlans).length < j.funded - min + 1) {
              let nextCount = j.funded;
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
          } else transition(next, j.id, j.gate, { funded: n, actor });
        } else if (action === 'assign') {
          const u = reviewers.find((u) => u.id === reviewer);
          if (!u) throw Error(t('Chọn người duyệt', 'Choose a reviewer'));
          x.delegate = { id: u.id, name: u.name };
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
        } else
          transition(
            next,
            j.id,
            j.gate,
            action ? { decision: action, reason: note, actor } : { ...values, actor },
          );
        if ((cpo && !action) || x.gate === 'Approved') delete x.rejectedPlans;
        if (x.gate === 'Approved') {
          const remainder = next.jobs.find(
            (other) => other.parent === x.id && other.gate === 'CPO',
          );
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
        let el = e.target.closest('details');
        while (el) {
          el.open = true;
          el = el.parentElement.closest('details');
        }
      }}
      onSubmit={submit}
      noValidate={!!action}
    >
      {app && !hm && (
        <div className="reviewShortcuts">
          {[
            ['.reviewTitle', t('Yêu cầu', 'Request')],
            ...(ta
              ? [
                  ['.sourcing .widePanel', t('Nhân sự', 'People')],
                  ['.reviewProposal', t('Đề xuất', 'Proposal')],
                ]
              : cpo
                ? [
                    ['.alignment', t('Đối chiếu', 'Comparison')],
                    ['.reviewBudget', t('Đến ngân sách', 'Go to budget')],
                    ['.economics', t('Tài chính', 'Financials')],
                  ]
                : [
                    ['.reviewPlans', t('Phương án duyệt', 'Approval options')],
                    ['.economics', t('Tài chính', 'Financials')],
                  ]),
          ].map(([selector, label]) => (
            <button
              type="button"
              key={selector}
              onClick={(e) => {
                const form = e.currentTarget.form;
                const panel = form.querySelector(selector);
                if (!panel) return;
                if (selector === '.reviewBudget') {
                  const name = !f.total
                    ? onlyInternal
                      ? 'internalCost'
                      : 'cost'
                    : !f.revenue && app.access.field('rate') === 2
                      ? 'monthly'
                      : 'funded';
                  form.elements.namedItem(name)?.focus({ preventScroll: true });
                } else {
                  const heading = panel.querySelector('h1,h2') || panel;
                  heading.tabIndex = -1;
                  heading.focus({ preventScroll: true });
                }
                panel.scrollIntoView?.({ block: 'start' });
              }}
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
      <article>
        {app && !hm ? (
          <div className="reviewTitle">
            <h1>{j.title}</h1>
            <p>
              {[
                j.client,
                j.qty + ' ' + t('người', j.qty === 1 ? 'hire' : 'hires'),
                j.grade,
                l.fullDate(j.due),
              ]
                .filter(Boolean)
                .join(' / ')}
            </p>
            {!ta && (
              <div className="reviewNumbers">
                {f.total != null && (
                  <span>
                    {t('Chi phí tháng', 'Monthly cost')} <b>{usd(f.total)}</b>
                  </span>
                )}
                {f.margin != null ? (
                  <>
                    <span>
                      {t('Lãi gộp tháng', 'Monthly gross profit')} <b>{usd(f.profit)}</b>
                    </span>
                    <span>
                      {t('Biên tháng', 'Monthly margin')}{' '}
                      <b>{f.margin.toLocaleString(l.locale, { maximumFractionDigits: 1 })}%</b>
                    </span>
                  </>
                ) : (
                  <span>
                    {!f.total
                      ? t('Chưa có chi phí nhân sự', 'Staffing cost missing')
                      : t(
                          'Chưa có giá bán để tính biên lợi nhuận',
                          'Rate needed to calculate margin',
                        )}
                  </span>
                )}
              </div>
            )}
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
                  t('Đề xuất nguồn lực', 'Propose staffing'),
                  t('Thẩm định ngân sách', 'Review budget'),
                  t('Duyệt đề xuất', 'Executive review'),
                ][i]
              }
            </h1>
            {!hm && (
              <p className="subtitle">
                {j.client}　/　{j.qty} × {j.grade} {j.title}　/　{l.fullDate(j.due)}
              </p>
            )}
            {app && (
              <p className="subtitle">
                {
                  [
                    t(
                      'Quản lý tuyển dụng sẽ chọn nguồn ứng viên và đề xuất mức lương sau khi bạn gửi yêu cầu.',
                      'After you submit the request, the TA Manager will review sourcing options and propose a salary range.',
                    ),
                    t(
                      'Xem danh sách người phù hợp. Nếu cần tuyển ngoài, hãy phân công người phụ trách trước khi gửi CPO duyệt ngân sách.',
                      'Review the matches. If you need to hire externally, assign a recruiter before sending the budget proposal to the CPO.',
                    ),
                    flags.length
                      ? t(
                          'Kiểm tra chi phí và lý do cần CEO phê duyệt yêu cầu này.',
                          'CEO approval is required. Review costs and the reasons for escalation.',
                        )
                      : t(
                          'Kiểm tra số người và chi phí trước khi duyệt.',
                          'Check headcount and costs before approving.',
                        ),
                    t(
                      'Chọn số vị trí bạn đồng ý duyệt. CPO sẽ xem xét các vị trí còn lại.',
                      'Choose how many positions to approve. The CPO will review the remaining positions.',
                    ),
                  ][i]
                }
              </p>
            )}
          </>
        )}
        {j.reason && <blockquote>{j.reason}</blockquote>}
        {j.delegate && (
          <p className="summary">
            {t('Người duyệt', 'Reviewer')} {j.delegate.name}
          </p>
        )}
        {!hm && <Dossier {...common} staff={staff} pool={pool} />}
        <div className={ta ? 'grid sourcing' : 'grid'}>
          {hm ? (
            <IntakePanel {...common} />
          ) : ta ? (
            <Sourcing {...common} staff={staff} pool={pool} />
          ) : (
            <>
              {app && <Alignment {...common} staff={staff} pool={pool} />}
              {cpo &&
                (app ? (
                  <details className="widePanel">
                    <summary>
                      {t('Đối chiếu hồ sơ nhân sự', 'Review matching profiles')} (
                      {staff.length + pool.length})
                    </summary>
                    <Candidates {...common} staff={staff} pool={pool} mode="cpo" />
                  </details>
                ) : (
                  <section className="widePanel">
                    <Candidates {...common} staff={staff} pool={pool} mode="cpo" />
                  </section>
                ))}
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
                  <small>
                    {t(
                      'USD mỗi tháng. Chi phí mỗi người đã bao gồm phụ phí.',
                      'Monthly USD. Unit costs include overhead.',
                    )}
                  </small>
                  <div className="pair">
                    {field('funded', t('Số người duyệt', 'Approved seats'), 'number', {
                      min: Math.max(1, f.internal),
                      max: cpo ? j.qty : j.funded,
                    })}
                    {cpo && (
                      <>
                        {field('envelope', t('Ngân sách tháng', 'Monthly budget cap'), 'number', {
                          required: false,
                          min: 1,
                        })}
                        {outside > 0 && (
                          <>
                            {field('approvedLow', t('Lương từ', 'Min salary'), 'number', {
                              min: 1,
                            })}
                            {field('budget', t('Trần lương', 'Max salary'), 'number', {
                              min: v.approvedLow,
                            })}
                          </>
                        )}
                        {field(
                          onlyInternal ? 'internalCost' : 'cost',
                          outside
                            ? t('Chi phí mỗi người mới', 'Cost per hire')
                            : t('Chi phí / người', 'Cost per person'),
                          'number',
                          { min: 1 },
                        )}
                        {!!f.internal &&
                          !!outside &&
                          field(
                            'internalCost',
                            t('Chi phí / nội bộ', 'Cost per transfer'),
                            'number',
                            { min: 1, required: false },
                          )}
                        {field(
                          'delayDays',
                          t('Số ngày làm việc trễ', 'Delay in working days'),
                          'number',
                          { min: 0, max: 365, required: false },
                        )}
                        {field(
                          'monthly',
                          t('Giá bán mỗi người', 'Client rate per person'),
                          'number',
                          {
                            required: false,
                            step: 'any',
                            disabled: app && app.access.field('rate') !== 2,
                            min: 0.01,
                          },
                        )}
                        {field('status', t('Kế hoạch', 'Plan'), ['Budgeted', 'Unbudgeted'])}
                      </>
                    )}
                  </div>
                  {cpo && check('escalate', t('Chủ động trình CEO', 'Request CEO review'))}
                  {cpo &&
                    f.pool > 0 &&
                    check('fallback', l.tr('Allow external sourcing if Talent Pool falls through'))}
                  {cpo &&
                    field('cpoNote', t('Ý kiến CPO', 'CPO note'), 'area', {
                      required: v.escalate || f.margin == null || f.margin < 35,
                    })}
                </section>
              )}
            </>
          )}
        </div>
      </article>
      <footer>
        {error && <div role="alert">{error}</div>}
        {action ? (
          <>
            <strong>
              {
                {
                  approvePlan: t('Duyệt ', 'Approve ') + v.funded + t(' vị trí', ' seats'),
                  rejectPlan:
                    t('Từ chối ', 'Decline ') +
                    v.funded +
                    t(' vị trí', ' seats') +
                    (Object.keys(j.rejectedPlans || {}).length ===
                    j.funded - Math.max(1, j.selected?.length || 0)
                      ? t(' / Sẽ từ chối toàn bộ yêu cầu', ' / This declines the entire request')
                      : ''),
                  returnHM: t('Trả về HM', 'Return to HM'),
                  return: t('Trả về', 'Return to') + ' ' + (cpo ? 'TAM' : 'CPO'),
                  decline: t('Từ chối', 'Decline'),
                  assign: t('Chuyển duyệt', 'Assign review'),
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
            {!hm && i !== 3 && (
              <button type="button" className="reject" onClick={() => act('decline')}>
                {t('Từ chối', 'Decline')}
              </button>
            )}
            {reviewers.length > 0 && (
              <button type="button" onClick={() => act('assign')}>
                {t('Chuyển duyệt', 'Assign review')}
              </button>
            )}
            {ta && app && <DraftButton {...common} />}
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
            {i !== 3 && (
              <button
                type="submit"
                disabled={busy || !!v.pending}
                className="primary"
                aria-label={
                  app && l.lang === 'en'
                    ? hm
                      ? 'Send to TA Manager'
                      : ta
                        ? 'Send to CPO'
                        : flags.length
                          ? 'Send to CEO'
                          : 'Approve position'
                    : undefined
                }
              >
                {app && hm ? l.tr('Send to TA Manager') : primary}
                <ArrowRight size={16} />
              </button>
            )}
          </>
        )}
      </footer>
    </form>
  );
}
