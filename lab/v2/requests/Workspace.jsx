import { ask } from '../Confirm.jsx';
import React, { useState } from 'react';
import { PanelLeft, Rows3 } from 'lucide-react';
import { useLanguage } from '../i18n.js';
import { Editor } from './Editor.jsx';
import { initialValues } from './submission.js';
import { dueLabel } from '../model.js';
import { confirmDelivery, gateLabel, outcome, returnedBy } from '../workflow.js';
import styles from './preview.css?inline';
import './workspace.css';

import { Builder } from './Builder.jsx';
import { Amendment } from '../Amendment.jsx';
import { SourceReview } from '../SourceReview.jsx';
import { OfferReview } from './OfferReview.jsx';
import { MonitorLinks, requestType } from './Approval.jsx';
import {RequestActions} from '../RequestActions.jsx';
import {confirmRequest} from '../projectScope.js';
export function Workspace({ d, original }) {
  const [revise,setRevise]=useState(false);
  const {lang}=useLanguage();
  if(original?.returnedTo || original?.revisionRequest || (original?.cancelRequest && original.cancelRequest.status!=='completed')) return <section className="panel flow"><h2>{original.title}</h2><RequestActions d={d} j={original}/></section>;
  if(['Hiring Manager','TA Manager'].includes(original?.gate) && original.submittedBy && original.hmConfirmed===false &&
    original.requesterId===d.access.identity && !original.reason && !revise){
    return <section className="panel flow">
      <h2>{original.title}</h2>
      <p>{original.client} — {original.qty} — {original.grade} — {original.due}</p>
      <p>{original.skills.join(', ')}</p>
      <p>{original.description}</p>
      <RequestActions d={d} j={original}/>
      <p>{original.responsibilities}</p>
      {original.gate==='Hiring Manager' && <button type="button" onClick={()=>setRevise(true)}>{lang==='vi'?'Xem và chỉnh sửa':'Review and edit'}</button>}
      <button type="button" className="primary" onClick={()=>d.write('Confirm hiring request',db=>confirmRequest(db,d.access,original.id),d.close)}>
        {lang==='vi'?'Xác nhận yêu cầu':'Confirm hiring request'}
      </button>
    </section>
  }
  if(original?.conditionalApproval && !revise){
    const vi=lang==='vi';
    return <form className="panel flow" onSubmit={e=>{
      e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');
      d.write('Delivery confirmed',db=>confirmDelivery(db,original.id,d.access.identity,reason),d.close);
    }}><h2>{vi?'Đã duyệt ngân sách, chờ HM xác nhận':'Budget approved, awaiting HM confirmation'}</h2>
    <p>{original.title} / {original.proposedCount} / {original.qty} / {vi?'Tối thiểu':'Minimum'} {original.minPeople}</p>
    <p>{vi?'Hạn phản hồi':'Respond by'} {new Date(original.conditionalApproval.respondBy).toLocaleDateString(lang)}</p>
    <label>{vi?'Phương án triển khai':'Delivery plan'}<textarea name="reason" required/></label>
    <button type="submit" className="primary">{vi?'Xác nhận triển khai':'Confirm delivery'}</button>
    <button type="button" onClick={()=>setRevise(true)}>{vi?'Đề xuất điều chỉnh':'Revise request'}</button></form>;
  }
  if(original?.gate==='Hiring Manager' && original.reason && !revise)return <><Builder d={d} original={original}/><RequestActions d={d} j={original}/></>;
  if (!original || original.gate === 'Hiring Manager') return <Builder d={d} original={original} />;
  return d.page === 'approvals' ? (
    <ReviewInbox d={d} initial={original} />
  ) : (
    <Approval d={d} original={original} />
  );
}
function Approval({ d, original: j, onComplete, draft, remember }) {
  const l = useLanguage();
  const [v, set] = useState(() => draft?.v || initialValues(d, j)),
    [action, act] = useState(draft?.action || ''),
    [note, write] = useState(draft?.note || ''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [reviewer, assign] = useState(draft?.reviewer || '');
  const previous = React.useRef({ v, action, note, reviewer });
  React.useEffect(() => {
    const old = previous.current;
    if (old.v === v && old.action === action && old.note === note && old.reviewer === reviewer)
      return;
    // Opening a reason box is not an edit; only typed values count as unsaved.
    const edited =
      previous.current.edited || old.v !== v || old.note !== note || old.reviewer !== reviewer;
    previous.current = { v, action, note, reviewer, edited };
    remember?.(previous.current);
  }, [v, action, note, reviewer, remember]);

  function save(apply) {
    let nextCount;
    d.write(
      (next) => [outcome(j, next.jobs.find((job) => job.id === j.id)), j.title],
      (next) => {
        const x = next.jobs.find((job) => job.id === j.id);
        if (!x) throw Error('Record changed or unavailable. Refresh and review.');
        nextCount = apply(next, x);
      },
      () => {
        if (nextCount || action === 'assign') {
          set((old) => ({ ...old, ...(nextCount ? { funded: nextCount } : {}) }));
          act('');
          write('');
          assign('');
          warn('');
        } else if (onComplete) onComplete();
        else d.close();
      },
    );
  }
  return (
    <div className="requestWorkspace">
      <style>{'@scope (.requestWorkspace){' + styles + '}'}</style>
      <Editor
        {...{
          app: d,
          creating: false,
          db: d.db,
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
        }}
      />
      <RequestActions d={d} j={j}/>
    </div>
  );
}

export function reviewable(d, j) {
  return (
    !d.live &&
    !d.member && !j?.revisionRequest && !j?.cancelRequest &&
    j?.workflow &&
    d.canReview(j.gate) &&
    (!d.access.forJob || d.access.forJob(j).can({'TA Manager':'ta',CPO:'budget',CEO:'exception'}[j.gate])) &&
    (j.delegate?.id!==d.access.identity || (j.delegate.job===j.id && j.delegate.until>Date.now())) &&
    (j.gate === 'TA Manager' ||
      (['CPO', 'CEO'].includes(j.gate) &&
        ['rate', 'margin', 'budget', 'offer'].every((k) => d.access.field(k) > 0)))
  );
}

const searchKey = (text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd').trim();
export function ReviewInbox({ d, initial, children }) {
  const { lang, fmt, tr } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const finance=['CPO','CEO'].includes(d.role);
  const [financeSection,selectFinance]=useState('finance');
  const [query, search] = useState(''),
    [selected, pick] = useState(initial?.id || d.route.item),
    [table, toggle] = useState(false),
    [reset, resetForm] = useState(0);
  // Keep edits within this mounted reviewer session, never in browser storage.
  const [drafts, replace] = useState(() => new Map());
  const version = (j) => [j.id, j.gate, j.history?.length, j.taAccepted, j.delegate?.id].join('/');
  function remember(j, values) {
    replace((old) => {
      const next = new Map(old);
      if (values) next.set(version(j), values);
      else next.delete(version(j));
      return next;
    });
  }
  // Everything waiting for a CPO or CEO decision sits in one list. The dialog shows requests only.
  const extras =
    finance && !initial
      ? [
          ...d.pending.filter((j) => j.amendment || j.changeSource),
          ...d.offersPending.map((c) => {
            const j = d.db.jobs.find((x) => x.id === c.job) || {};
            return { ...j, id: c.id, title: c.name, skills: j.skills || [], offer: c.offer, candidate: c };
          }),
        ]
      : [];
  // When the item reached this approver: the last step for a request, the submission for an offer.
  const since = (j) =>
    j.candidate
      ? Date.parse(j.offer?.submittedAt || j.candidate.since || '') || null
      : j.amendment?.time || Date.parse(j.history?.at(-1)?.time || '') || null;
  const rows = [...d.pending.filter((j) => reviewable(d, j)||j.revisionRequest||j.cancelRequest), ...extras].sort(
    (a, b) =>
      (since(a) || Infinity) - (since(b) || Infinity) ||
      (a.due || '9999').localeCompare(b.due || '9999'),
  );
  const waited = (j) => {
    const days = since(j) ? Math.floor((Date.now() - since(j)) / 864e5) : 0;
    return days > 0 ? t(`chờ ${days} ngày`, `waiting ${days}d`) : null;
  };

  // A notification names the item to open; follow it once, then let the reviewer move on.
  React.useEffect(() => {
    if (!d.route.item) return;
    pick(d.route.item);
    d.go({ item: null }, true);
  }, [d.route.item]);
  const match = searchKey(query);
  const filtered = rows.filter((j) =>
    searchKey([j.title, j.client, j.requesterName, j.id, ...j.skills].join(' ')).includes(match),
  );
  const active = filtered.find((j) => j.id === (initial?.id || selected)) || filtered[0];
  if (!initial && d.route.modal === 'job' && reviewable(d, d.job)) return children || null;
  if (!rows.length) return initial ? children || null : <><MonitorLinks d={d} t={t} />{children}</>;
  const choose = (j) => {
    if (initial) d.go({ modal: 'job', id: j.id }, true);
    else pick(j.id);
  };
  const next = () => {
    remember(active, null);
    const remaining = filtered.filter((j) => j.id !== active.id);
    const other =
      filtered[filtered.indexOf(active) + 1] ||
      remaining[0] ||
      rows.find((j) => j.id !== active.id);
    if (!remaining.length) search('');
    if (initial) {
      if (other) d.go({ modal: 'job', id: other.id }, true);
      else d.close();
    } else pick(other?.id);
  };
  return (
    <>
      {!initial && (
        <div className={finance?"reviewMode financeMode":"reviewMode"}>
          <h2>
            {finance ? t('Chờ duyệt', 'Pending') : t('Cần xử lý', 'To do')} <b>{rows.length}</b>
          </h2>
          <MonitorLinks d={d} t={t} />
          {/* One list, two ways to look at it. */}
          <div className="viewSwitch" role="group" aria-label={t('Kiểu xem', 'View')}>
            <button type="button" aria-pressed={!table} onClick={() => toggle(false)}>
              <PanelLeft size={16} aria-hidden="true" />
              {t('Chi tiết', 'Detail')}
            </button>
            <button type="button" aria-pressed={table} onClick={() => toggle(true)}>
              <Rows3 size={16} aria-hidden="true" />
              {t('Bảng', 'Table')}
            </button>
          </div>
        </div>
      )}
      {table ? (
        children
      ) : (
        <div className="reviewSplit requestDialog">
          <div className="reviewRail">
            <input
              type="search"
              placeholder={t('Tìm vị trí, dự án', 'Search roles or projects')}
              aria-label={t('Tìm yêu cầu', 'Search requests')}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <div className="reviewRows">
              {filtered.map((j) => (
                <button
                  type="button"
                  key={j.id}
                  aria-current={active?.id === j.id ? 'true' : undefined}
                  onClick={() => choose(j)}
                >
                  <strong className="railJob">{j.title}</strong>
                  <span className="railMeta">
                    <span>
                      {[
                        j.candidate
                          ? j.position || d.db.jobs.find((x) => x.id === j.candidate.job)?.title
                          : j.client,
                        !j.candidate && +j.qty > 0 && t(`${j.qty} người`, `${j.qty} needed`),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                    <time className="nowrap">
                      {j.candidate && j.offer?.expires
                        ? t('hạn ', 'expires ') + dueLabel(j.offer.expires)
                        : dueLabel(j.due)}
                    </time>
                  </span>
                  <span className="railNote">
                    <span className="railState">
                      {finance
                        ? requestType(j, t)
                        : returnedBy(j)
                          ? tr(gateLabel(j))
                          : j.taAccepted && j.gate === 'TA Manager'
                            ? t('Đang xử lý', 'In progress')
                            : j.gate === 'TA Manager'
                              ? t('Chờ TAM xem xét', 'Awaiting TAM review')
                              : tr(gateLabel(j))}
                    </span>
                    {waited(j) && <small>{waited(j)}</small>}
                    {drafts.get(version(j))?.edited && (
                      <small className="pendingEdit">{t('Chưa lưu', 'Unsaved')}</small>
                    )}
                  </span>
                </button>
              ))}
              {!filtered.length && <p>{tr('No results for these filters.')}</p>}
            </div>
          </div>
          {active?.revisionRequest||active?.cancelRequest ? <div className="decPane"><h2>{active.title}</h2><RequestActions d={d} j={active}/></div> : active?.candidate ? (
            <OfferReview key={active.id} d={d} c={active.candidate} />
          ) : active && extras.includes(active) ? (
            <div className="decPane" key={active.id}>
              <h2>{active.title + ': ' + requestType(active, t).toLowerCase()}</h2>
              {active.amendment ? (
                <Amendment d={d} j={active} inline />
              ) : (
                <SourceReview d={d} j={active} recruiters={[]} inline />
              )}
            </div>
          ) : active ? (
            <Approval
              key={version(active) + '/' + reset}
              d={{
                ...d,
                job: active,
                ...(finance?{financeSection,selectFinance}:{}),
                onDraftSaved: () => remember(active, null),
                discardEdit: drafts.get(version(active))?.edited
                  ? async () => {
                      if (
                        !(await ask(
                          t(
                            'Bỏ thay đổi chưa lưu của yêu cầu này?',
                            'Discard unsaved changes to this request?',
                          ),
                        ))
                      )
                        return;
                      remember(active, null);
                      resetForm((n) => n + 1);
                    }
                  : null,
              }}
              original={active}
              onComplete={next}
              draft={drafts.get(version(active))}
              remember={(values) => remember(active, values)}
            />
          ) : (
            <div className="noReview">
              <button className="link" type="button" onClick={() => search('')}>
                {t('Xóa tìm kiếm', 'Clear search')}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
