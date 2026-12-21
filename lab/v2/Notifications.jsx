import { outcomeLabel } from './Decisions.jsx';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { stageKey } from './model.js';
import {
  BellRing,
  CalendarClock,
  CheckCheck,
  ClipboardCheck,
  FileText,
  UserRound,
  Users,
  SlidersHorizontal,
  X,
  ChevronDown,
  Inbox,
  Check,
  BriefcaseBusiness,
} from 'lucide-react';
import { useLanguage } from './i18n.js';
import { deadlineFor } from './hiringSteps.js';
import { days } from './insights.js';
import { timing } from './ta.js';
import './notifications.css';

const late = new Set([
  'Proposal overdue',
  'Acceptance overdue',
  'Feedback overdue',
  'Stage overdue',
  'Offer expired',
  'Overdue',
]);
const icons = {
  approvals: ClipboardCheck,
  offers: FileText,
  interviews: CalendarClock,
  candidates: UserRound,
  mobility: Users,
  skills: Users,
  onboarding: BriefcaseBusiness,
};
function describe(n, d, l, t) {
  if (n.decision)
    return {
      ...n,
      group: 3,
      order: -n.decision.time,
      Icon: ClipboardCheck,
      label:
        (n.decision.role === 'TA Manager' ? 'TAM' : 'CPO') + ' — ' + outcomeLabel(n.decision, l),
      caption: new Date(n.decision.time).toLocaleString(l.locale, {
        dateStyle: 'short',
        timeStyle: 'short',
      }),
    };
  const c =
    n.opts.modal === 'candidate' || n.opts.modal === 'onboard' || n.opts.modal === 'interview'
      ? d.candidates.find((x) => x.id === n.opts.id)
      : null;
  const j = n.opts.modal === 'job' ? d.jobBy(n.opts.id) : c?.job ? d.jobBy(c.job) : null;
  const m = n.opts.appointment ? d.meetings.find((x) => x.id === n.opts.appointment) : null;
  const when = m?.meeting ? new Date(m.meeting) : null;
  const group = late.has(n.label)
    ? 0
    : n.label === 'Upcoming'
      ? 1
      : n.label === 'No candidate update'
        ? 4
        : n.task
          ? 2
          : 3;
  let caption = '',
    order = Infinity;
  if (when && Number.isFinite(+when)) {
    order = +when;
    const day =
      when.toDateString() === new Date().toDateString()
        ? l.tr('Today')
        : when.toLocaleDateString(l.locale, { day: 'numeric', month: 'short' });
    caption =
      day +
      ' ' +
      when.toLocaleTimeString(l.locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  } else if (n.label === 'Stage overdue' && c?.since) {
    const elapsed = days(c.since);
    order = Date.parse(c.since);
    caption = t(
      elapsed + ' ngày ở bước ' + l.tr(stageKey(c)),
      elapsed + ' days in ' + l.tr(stageKey(c)),
    );
  } else if (n.label === 'Screening follow-up due' && c?.screen?.follow) {
    order = Date.parse(c.screen.follow);
    caption = t('Hẹn liên hệ ', 'Follow up ') + l.fmt(c.screen.follow);
  } else if (n.label === 'No candidate update' && c) {
    const since = new Date(c.updatedAt || (c.since || c.applied) + 'T00:00');
    if (Number.isFinite(+since)) {
      order = +since;
      caption =
        t('Cập nhật lần cuối ', 'Last updated ') +
        since.toLocaleDateString(l.locale, { day: 'numeric', month: 'short' });
    }
  } else if (n.label === 'Review onboarding' && c?.onboarding?.start) {
    caption = t('Nhận việc ', 'Starts ') + l.fmt(c.onboarding.start);
    order = Date.parse(c.onboarding.start);
  } else if (n.opts.modal === 'job' && j) {
    const deadline = timing(j, d.db.rules).due;
    if (deadline) {
      order = deadline;
      caption =
        t('Hạn ', 'Due ') +
        new Date(deadline).toLocaleString(l.locale, {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
    } else if (deadlineFor(j)) {
      order = Date.parse(deadlineFor(j));
      caption =
        (j.targetDate ? t('Hạn tuyển ', 'Hire by ') : t('Cần người ', 'Start ')) +
        l.fmt(deadlineFor(j));
    }
  }
  const context = [c && j?.title, j?.client].filter(Boolean).join(' / ');
  return { ...n, group, order, caption, context, Icon: icons[n.page] || BriefcaseBusiness };
}
export function Notifications({ d, list, state, save, mark }) {
  const l = useLanguage(),
    { tr } = l,
    t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const [tab, set] = useState('All'),
    [settings, toggle] = useState(false),
    [expanded, expand] = useState(false);
  const [unfolded, unfold] = useState({});
  const [full, setFull] = useState(false),
    [query, search] = useState('');
  const ref = useRef(null),
    scroll = useRef(null);
  const unread = list.filter((n) => !n.read).length;
  const tabs = ['All', 'Unread', 'Action required'];
  const names = [
    t('Quá hạn', 'Overdue'),
    t('Lịch phỏng vấn', 'Interviews'),
    t('Đang chờ xử lý', 'Pending actions'),
    t('Cập nhật', 'Updates'),
    t('Hồ sơ cần cập nhật', 'Candidates needing updates'),
  ];
  const rows = list
    .filter((n) => (tab === 'Unread' ? !n.read : tab === 'Action required' ? n.task : true))
    .map((n) => describe(n, d, l, t))
    .filter(
      (n) =>
        !full ||
        [n.name, n.context, tr(n.label), n.caption]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.order - b.order || Number(a.read) - Number(b.read));
  useLayoutEffect(() => {
    const el = ref.current,
      trigger = document.querySelector('button.bell');
    const align = () => {
      const r = trigger?.getBoundingClientRect();
      el.style.setProperty(
        '--bell-right',
        Math.max(10, Math.min(innerWidth - 470, innerWidth - (r?.right || innerWidth) + 2)) + 'px',
      );
      el.style.setProperty('--bell-top', Math.max(10, (r?.bottom || 44) + 9) + 'px');
    };
    align();
    el.showModal();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(align) : null;
    if (trigger?.parentElement) observer?.observe(trigger.parentElement);
    window.addEventListener('resize', align);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', align);
      el.close();
    };
  }, []);
  const flip = (n) =>
    save({
      read: n.read ? state.read.filter((id) => id !== n.id) : [...state.read, n.id],
    });
  const read = tr('Mark all as read'),
    prefs = tr('Notification preferences');
  return (
    <dialog
      ref={ref}
      className={full ? 'bellPanel bellFull' : 'bellPanel'}
      aria-label={tr('Notifications')}
      onCancel={(e) => {
        e.preventDefault();
        d.close();
      }}
      onPointerDown={(e) => {
        if (e.target !== ref.current) return;
        const r = ref.current.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          d.close();
      }}
    >
      <div className="bellHead">
        <h2>{tr('Notifications')}</h2>
        {unread > 0 && <span className="bellTotal">{unread}</span>}
        <div className="bellActions">
          <button
            type="button"
            aria-label={read}
            title={read}
            disabled={!unread}
            onClick={() => mark(list)}
          >
            <CheckCheck />
          </button>
          <button
            type="button"
            aria-expanded={settings}
            title={prefs}
            aria-label={prefs}
            onClick={() => toggle(!settings)}
          >
            <SlidersHorizontal />
            <span className="bellHidden">{prefs}</span>
          </button>
          <button type="button" aria-label={tr('Close')} onClick={d.close}>
            <X />
          </button>
        </div>
      </div>
      {settings && (
        <div className="bellSettings">
          <label>
            <input
              type="checkbox"
              checked={!state.muted}
              onChange={(e) => save({ muted: !e.target.checked })}
            />
            {tr('Show reminders and request updates')}
          </label>
          {(d.hm || d.role === 'CPO') && (
            <button type="button" className="link" onClick={() => d.open('access')}>
              {tr('Account access')}
            </button>
          )}
        </div>
      )}
      <div className="bellTabs">
        {tabs.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            onClick={() => {
              set(k);
              expand(false);
              scroll.current.scrollTop = 0;
            }}
          >
            {tr(k)}
          </button>
        ))}
      </div>
      {full && (
        <input
          className="bellSearch"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={t('Tìm thông báo', 'Search notifications')}
          aria-label={t('Tìm thông báo', 'Search notifications')}
        />
      )}
      <div className="bellFeed" ref={scroll}>
        {!rows.length && (
          <div className="bellEmpty">
            <Inbox />
            <strong>
              {tr(tab === 'Unread' ? 'No unread notifications.' : 'No outstanding items.')}
            </strong>
            {tab !== 'All' && list.length > 0 && (
              <button type="button" className="link" onClick={() => set('All')}>
                {t('Xem tất cả', 'View all')}
              </button>
            )}
          </div>
        )}
        {names.map((name, i) => {
          const items = rows.filter((n) => n.group === i);
          if (!items.length) return null;
          const fold = !full && i === 4 && items.length > 3;
          return (
            <div key={name} className="bellGroup" data-urgency={i}>
              <h3>
                {name}
                <span>{items.length}</span>
              </h3>
              {Object.entries(
                Object.groupBy(fold && !expanded ? items.slice(0, 3) : items, (n) => n.label),
              ).map(([label, batch]) => {
                const key = tab + i + label;
                const grouped = !full && batch.length >= 3 && i !== 4;
                return (
                  <React.Fragment key={key}>
                    {grouped && (
                      <button
                        type="button"
                        className="bellBatch"
                        aria-expanded={!!unfolded[key]}
                        onClick={() => unfold({ ...unfolded, [key]: !unfolded[key] })}
                      >
                        <strong>
                          {tr(label)} — {batch.length}
                        </strong>
                        <ChevronDown size={16} />
                        {!unfolded[key] && (
                          <small>
                            {batch
                              .slice(0, 2)
                              .map((n) => n.name)
                              .join(', ')}
                            …
                          </small>
                        )}
                      </button>
                    )}
                    {(!grouped || unfolded[key]) &&
                      batch.map((n) => {
                        const change =
                          (n.read
                            ? t('Đánh dấu chưa đọc', 'Mark as unread')
                            : t('Đánh dấu đã đọc', 'Mark as read')) +
                          ' — ' +
                          n.name;
                        return (
                          <div key={n.id} className="bellItem" data-read={n.read}>
                            <button
                              type="button"
                              className="bellOpen"
                              aria-label={[tr(n.label), n.name, n.context, n.caption]
                                .filter(Boolean)
                                .join(' ')}
                              onClick={() => {
                                mark([n]);
                                d.nav(n.page, n.opts);
                              }}
                            >
                              <span className="bellGlyph">
                                <n.Icon />
                              </span>
                              <span className="bellCopy">
                                <strong>{n.name || tr(n.label)}</strong>
                                {n.name && <span>{tr(n.label)}</span>}
                                {n.caption && (
                                  <small>
                                    <time>{n.caption}</time>
                                  </small>
                                )}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="bellRead"
                              title={change}
                              aria-label={change}
                              onClick={() => flip(n)}
                            >
                              {!n.read ? (
                                <>
                                  <i />
                                  <Check />
                                </>
                              ) : (
                                <BellRing />
                              )}
                            </button>
                          </div>
                        );
                      })}
                  </React.Fragment>
                );
              })}
              {fold && (
                <button
                  className="bellMore"
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => expand(!expanded)}
                >
                  {expanded
                    ? t('Thu gọn', 'Show less')
                    : t(
                        'Xem thêm ' + (items.length - 3) + ' hồ sơ',
                        'Show ' + (items.length - 3) + ' more',
                      )}
                  <ChevronDown />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button className="bellAll" type="button" onClick={() => setFull(!full)}>
        {full ? t('Thu gọn', 'Collapse') : t('Xem tất cả thông báo', 'View all notifications')}
      </button>
    </dialog>
  );
}
