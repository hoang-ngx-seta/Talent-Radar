import React from 'react';
import { CalendarDays, CircleX } from 'lucide-react';
import { Action, Field } from './Planning.jsx';
import { useLanguage } from './i18n.js';
import { requestControl, requestOwner, lockedRequest, canReview } from './requestControls.js';
import { projectJob } from './projectScope.js';
import { cancellation } from './cancellation.js';
import { committedOffer, sendingOffer } from './hiringGroups.js';
import { date } from './seatDates.js';

export function requestOptions(d, j) {
  const a = d.access, by = a.identity, owner = requestOwner(j);
  const reviewing = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(j.gate);
  const creator = by === owner || j.handoverOwner === by;
  if (lockedRequest(j)) return { pending: !!(j.allocationLock || j.revisionRequest ||
    (j.cancelRequest && j.cancelRequest.status !== 'completed')) };
  return {
    open: j.recruitmentOpen === false && j.gate === 'Approved',
    returned: !!j.returnedTo,
    returnJD: j.gate === 'Hiring Manager' && projectJob(j) && by === j.requesterId && by !== owner,
    change: (reviewing || j.gate === 'Approved') && (creator || by === j.requesterId ||
      a.forJob(j).can('ta') || (d.rec && j.owner === (a.user?.name || 'Linh Pham'))),
    cancel: creator && (reviewing || ['Approved', 'Paused'].includes(j.gate)),
  };
}

export function RequestActions({ d, j, options }) {
  const { lang, tr } = useLanguage(),
    vi = lang === 'vi',
    t = (a, b) => (vi ? a : b);
  if (!j || d.live || !d.access) return null;
  options ??= requestOptions(d, j);
  const a = d.access,
    by = a.identity,
    g = a.forJob(j);
  const r = j.revisionRequest,
    cancel = j.cancelRequest;
  const run = (action, v) =>
    d.write('Request', (db) =>
      requestControl(db, a, {
        id: j.id,
        action,
        note: v.note,
        ...(action === 'change' ? { qty: +v.qty, due: v.due, target: v.target || undefined } : {}),
      }),
    );
  const reason = <Field label={t('Lý do đề nghị', 'Request reason')} name="note" />;
  const reviewing = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(j.gate);
  const cancelAction = (action, label) => (
    <Action
      key={action}
      label={label}
      run={(v) =>
        d.write('Cancellation', (db) => cancellation(db, a, { id: j.id, action, note: v.note }))
      }
    >
      {reason}
    </Action>
  );
  if (cancel)
    return cancel.status === 'completed' ? null : (
      <section className="notice">
        <strong>{t('Đang xử lý hủy yêu cầu', 'Cancellation in progress')}</strong>
        <p>{cancel.note}</p>
        {cancel.clarification && <p>{cancel.clarification}</p>}
        {cancel.status === 'blocked' && (
          <p>{t('Chờ người duyệt độc lập', 'Awaiting independent approval')}</p>
        )}
        {cancel.status === 'approved' &&
          d.candidates
            .filter(
              (c) =>
                c.job === j.id &&
                (c.onboarding?.status === 'Pending' || committedOffer(c) || sendingOffer(c)),
            )
            .map((c) => (
              <p key={c.id}>
                {c.name} / {c.owner} / {c.onboarding?.status || c.offer?.state}
              </p>
            ))}
        {by === cancel.by ? (
          <>
            {cancel.status === 'clarify' &&
              cancelAction('resubmit', t('Bổ sung lý do', 'Resubmit request'))}
            {['clarify', 'pending', 'blocked'].includes(cancel.status) &&
              cancelAction('withdraw', t('Rút đề nghị', 'Withdraw request'))}
          </>
        ) : (
          cancel.status === 'pending' &&
          canReview(a, j, cancel.reviewer) && (
            <>
              {cancelAction('approve', t('Duyệt hủy', 'Approve cancellation'))}
              {cancelAction('clarify', t('Yêu cầu bổ sung', 'Request clarification'))}
              {cancelAction('reject', t('Từ chối hủy', 'Reject cancellation'))}
            </>
          )
        )}
      </section>
    );
  if (r)
    return (
      <section className="notice">
        <strong>{t('Chờ duyệt điều chỉnh', 'Change pending')}</strong>
        <p>{r.note}</p>
        <p>
          HC {r.oldQty} → {r.qty} / {t('Hạn', 'Due')} {r.oldDue} → {r.due}
        </p>
        {r.target && (
          <p>
            {t('Chuyển sang', 'Transfer to')} {d.jobs.find((x) => x.id === r.target)?.title}
          </p>
        )}
        {r.clarification && <p>{r.clarification}</p>}
        {r.status === 'resolving' && (
          <p>
            {t(
              'Còn cam kết hoặc ứng viên đang giữ chỗ. Kiểm tra lại trước khi trình.',
              'Resolve outstanding commitments before submitting.',
            )}
          </p>
        )}
        {r.status === 'blocked' && (
          <p>{t('Chờ người duyệt độc lập', 'Awaiting independent approval')}</p>
        )}
        {(by === r.by
          ? r.status === 'clarify'
            ? ['supplement', 'withdraw']
            : r.status === 'resolving'
              ? ['submit', 'withdraw']
              : ['withdraw']
          : r.status === 'pending' && canReview(a, j, r.reviewer)
            ? ['approve', 'clarify', 'reject']
            : []
        ).map((action) => (
          <Action
            key={action}
            label={
              vi
                ? {
                    submit: 'Kiểm tra lại và trình duyệt',
                    clarify: 'Yêu cầu bổ sung',
                    supplement: 'Gửi bổ sung',
                    approve: 'Duyệt điều chỉnh',
                    reject: 'Từ chối điều chỉnh',
                    withdraw: 'Rút đề nghị',
                  }[action]
                : action + ' change'
            }
            run={(v) => run(action, v)}
          >
            {reason}
          </Action>
        ))}
      </section>
    );
  if (j.allocationLock)
    return <p>{t('Chờ duyệt chuyển chỉ tiêu', 'Pending headcount transfer')}</p>;
  if (lockedRequest(j)) return null;
  return (
    <>
      {options.open && (
        <section className="notice">
          <p>{t('Đã duyệt, chưa mở tuyển', 'Approved, not yet open')}</p>
          {g.can('ta') && (
            <button type="button" onClick={() => run('open', {})}>
              {t('Mở tuyển Job này', 'Open this job')}
            </button>
          )}
        </section>
      )}
      {j.returnedTo ? (
        <>
          <p>{j.reason}</p>
          {by === j.returnedTo && (
            <Action label={t('Gửi lại HM', 'Resubmit to HM')} run={(v) => run('resubmit', v)}>
              <label>
                {t('Mô tả công việc', 'Job description')}
                <textarea name="note" required defaultValue={j.description} />
              </label>
            </Action>
          )}
        </>
      ) : (
        <>
          {options.returnJD && (
            <Expandable>
              <summary>{t('Trả người tạo sửa JD', 'Return JD to author')}</summary>
              <Action label={t('Trả lại', 'Return')} run={(v) => run('returnCreator', v)}>
                {reason}
              </Action>
            </Expandable>
          )}
          {options.change && (
              <Expandable>
                <summary>
                  <CalendarDays size={18} />
                  <span>{t('Đổi hạn tuyển hoặc số lượng', 'Change deadline or headcount')}
                    <small>{j.qty}{t(' người, hạn ', ' hires, due ')}{j.due ? j.due.split('-').reverse().join('/') : '—'}</small>
                  </span>
                </summary>
                <Action
                  label={t('Trình điều chỉnh', 'Submit change')}
                  run={(v) => run('change', v)}
                >
                  <Field
                    type="date"
                    name="due"
                    min={date()}
                    label={t('Hạn tuyển', 'Due date')}
                    defaultValue={j.due}
                  />
                  <Field
                    type="number"
                    name="qty"
                    min={1}
                    max={j.qty}
                    readOnly={reviewing}
                    label={t('Số lượng', 'Headcount')}
                    defaultValue={j.qty}
                  />
                  {g.can('ta') &&
                    j.gate === 'Approved' &&
                    j.requestGroup &&
                    d.jobs.some(
                      (x) => x.id !== j.id && x.requestGroup === j.requestGroup && !x.parent,
                    ) && (
                      <label>
                        {t('Phần chỉ tiêu giảm', 'Released headcount')}
                        <select name="target">
                          <option value="">
                            {t('Dừng tuyển phần này', 'Close these positions')}
                          </option>
                          {d.jobs
                            .filter(
                              (x) =>
                                x.id !== j.id &&
                                x.gate === 'Approved' &&
                                x.requestGroup === j.requestGroup &&
                                !x.parent,
                            )
                            .map((x) => (
                              <option key={x.id} value={x.id}>
                                {t('Chuyển sang', 'Transfer to')} {x.title}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                  {reason}
                </Action>
              </Expandable>
            )}
        </>
      )}
      {options.cancel && (
        <Expandable>
          <summary className="cancelJob"><CircleX size={18}/>{t('Đề nghị hủy yêu cầu', 'Cancel position')}</summary>
          {cancelAction('request', t('Đề nghị hủy', 'Request cancellation'))}
        </Expandable>
      )}
    </>
  );
}

function Expandable({ children }) {
  const [open, setOpen] = React.useState(false);
  const [summary, ...form] = React.Children.toArray(children);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      {summary}
      {open && form}
    </details>
  );
}
