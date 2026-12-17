import React, { useState } from 'react';
import { useLanguage } from '../i18n.js';
import { Editor } from './Editor.jsx';
import { initialValues } from './submission.js';
import styles from './preview.css?inline';
import './workspace.css';

import { Builder } from './Builder.jsx';
export function Workspace({ d, original }) {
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
    previous.current = { v, action, note, reviewer };
    remember?.(previous.current);
  }, [v, action, note, reviewer, remember]);

  function save(apply) {
    let nextCount;
    d.write(
      ['Review saved', j.title],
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
    </div>
  );
}

export function reviewable(d, j) {
  return (
    !d.live &&
    !d.member &&
    j?.workflow &&
    d.canReview(j.gate) &&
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
  const [financeSection,selectFinance]=useState(d.role==='CEO'?'plans':'summary');
  const [query, search] = useState(''),
    [selected, pick] = useState(initial?.id),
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
  const rows = d.pending
    .filter((j) => reviewable(d, j))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));

  const match = searchKey(query);
  const filtered = rows.filter((j) =>
    searchKey([j.title, j.client, j.requesterName, j.id, ...j.skills].join(' ')).includes(match),
  );
  const active = filtered.find((j) => j.id === (initial?.id || selected)) || filtered[0];
  if (!rows.length || (!initial && d.route.modal === 'job' && reviewable(d, d.job)))
    return children || null;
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
          <button type="button" aria-pressed={!table} onClick={() => toggle(false)}>
            {finance?t('Chờ duyệt','Pending'):t('Hộp thư', 'Inbox')} ({rows.length})
          </button>
          <button type="button" aria-pressed={table} onClick={() => toggle(true)}>
            {t('Danh sách', 'List')}
          </button>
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
                  <strong className="railJob">{j.title}
                    {drafts.has(version(j)) && (
                      <small className="pendingEdit">{t('Chưa lưu', 'Unsaved')}</small>
                    )}
                  </strong>
                  <span>
                    {j.client} <time>{fmt(j.due)}</time>
                  </span>
                  <small>
                    {j.qty} {t('người', j.qty === 1 ? 'hire' : 'hires')}{' '}
                    {j.grade && ' / ' + j.grade}{' '}
                    {j.taAccepted && j.gate === 'TA Manager'
                      ? ' / ' + t('Đang xử lý', 'In progress')
                      : ''}
                  </small>
                </button>
              ))}
              {!filtered.length && <p>{tr('No results for these filters.')}</p>}
            </div>
          </div>
          {active ? (
            <Approval
              key={version(active) + '/' + reset}
              d={{
                ...d,
                job: active,
                ...(finance?{financeSection,selectFinance}:{}),
                onDraftSaved: () => remember(active, null),
                discardEdit: drafts.has(version(active))
                  ? () => {
                      if (
                        !window.confirm(
                          t(
                            'Bỏ thay đổi chưa lưu của yêu cầu này?',
                            'Discard unsaved changes to this request?',
                          ),
                        )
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
