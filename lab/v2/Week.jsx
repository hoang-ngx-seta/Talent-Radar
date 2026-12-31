import { ChevronLeft, ChevronRight, Ellipsis, PanelLeft, Plus, Video } from 'lucide-react';
import React from 'react';
import { useLanguage } from './i18n.js';
import { date } from './model.js';
import { platforms } from './Rooms.jsx';
import { dayOf, canMoveMeeting, moveMeeting } from './Schedule.jsx';
import { conflictingIds } from './tones.js';

const range = (n) => Array.from({ length: n }, (_, i) => i);
const at = (key) => new Date(`${key}T12:00`);
function add(key, n, months = 0) {
  const t = at(key);
  if (months) t.setMonth(t.getMonth() + months, 1);
  t.setDate(t.getDate() + n);
  return dayOf(t);
}
function monthDays(key) {
  const first = `${key.slice(0, 7)}-01`;
  const offset = at(first).getDay();
  const size = at(add(first, -1, 1)).getDate();
  return range(Math.ceil((offset + size) / 7) * 7).map((i) => add(first, i - offset));
}
const clock = (t) => new Date(t).toTimeString().slice(0, 5);
function blocks(list, key) {
  const midnight = Date.parse(`${key}T00:00`);
  const tomorrow = Date.parse(`${add(key, 1)}T00:00`);
  const events = list.flatMap((m) => {
    const start = Date.parse(m.meeting),
      end = start + (m.duration || 60) * 60000;
    if (end <= midnight || start >= tomorrow) return [];
    const top =
      start <= midnight ? 0 : new Date(start).getHours() * 60 + new Date(start).getMinutes();
    const bottom =
      end >= tomorrow ? 1440 : new Date(end).getHours() * 60 + new Date(end).getMinutes();
    return [{ m, top, bottom: Math.max(top + 15, bottom), label: `${clock(start)}–${clock(end)}` }];
  });
  let group = [],
    ends = [],
    last = 0;
  for (const event of events) {
    if (event.top >= last) {
      group = [];
      ends = [];
    }
    let lane = ends.findIndex((end) => end <= event.top);
    if (lane < 0) lane = ends.length;
    ends[lane] = event.bottom;
    event.lane = lane;
    group.push(event);
    for (const e of group) e.width = 100 / ends.length;
    last = Math.max(last, event.bottom);
  }
  return events;
}
function Grid({ list, days, select, book, move, focus, showDay, now, scrollTo }) {
  const { tr, locale, lang } = useLanguage();
  const ref = React.useRef(null);
  const dragged=React.useRef(null);
  const events = list.filter((m) => days.includes(dayOf(m.meeting)));
  const firstHour = events.length
    ? Math.min(...events.map((m) => new Date(m.meeting).getHours()))
    : 9;
  const hour = scrollTo ? new Date(scrollTo).getHours() : firstHour;
  React.useLayoutEffect(() => {
    ref.current.scrollTop = Math.max(0, (hour - 1) * 72);
  }, [hour]);
  return (
    <div className="weekScroll" ref={ref}>
      <table
        className="weekTable"
        aria-label={tr('Interview schedule')}
        style={{ minWidth: 54 + days.length * 112 }}
      >
        <thead>
          <tr>
            <th>
              {
                Intl.DateTimeFormat(locale, { timeZoneName: 'shortOffset' })
                  .formatToParts(now)
                  .find((i) => i.type === 'timeZoneName')?.value
              }
            </th>
            {days.map((key) => (
              <th
                key={key}
                aria-current={key === date() ? 'date' : undefined}
                data-weekend={![1, 2, 3, 4, 5].includes(at(key).getDay())}
              >
                <button type="button" className="dayLabel" onClick={() => showDay(key)}>
                  <b>{at(key).getDate()}</b>
                  {lang === 'vi'
                    ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][at(key).getDay()]
                    : at(key).toLocaleDateString(locale, { weekday: 'short' })}
                </button>
                {book && key >= date() && (
                  <button
                    type="button"
                    className="dayAdd"
                    aria-label={`${tr('Schedule interview')} ${key}`}
                    onClick={() => book(key)}
                  >
                    <Plus size={14} />
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              {range(24).map((h) => (
                <div key={h} className="hourMark">
                  {h}
                </div>
              ))}
            </td>
            {days.map((key) => (
              <td key={key} data-weekend={[0, 6].includes(at(key).getDay())}>
                <div className="dayColumn">
                  {book &&
                    range(48).map((i) => {
                      const time =
                        String(Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00');
                      const slot = `${key}T${time}`;
                      return (
                        <button
                          type="button"
                          key={time}
                          className="slot"
                          onDragOver={e=>{if(dragged.current && Date.parse(slot)>Date.now()) e.preventDefault()}}
                          onDrop={e=>{
                            e.preventDefault();
                            if(dragged.current) move(dragged.current,slot);
                            dragged.current=null;
                          }}
                          tabIndex={key === focus && i === 18 ? 0 : -1}
                          disabled={Date.parse(slot) <= now}
                          aria-label={`${key} ${time}`}
                          onClick={() => book(key, time)}
                        >
                          <span>{time} +</span>
                        </button>
                      );
                    })}
                  {blocks(list, key).map(({ m, top, bottom, width, lane, label }) => {
                    const info = [
                      label,
                      m.name,
                      m.title || m.jobTitle,
                      platforms[m.provider],
                      tr(m.status || 'Scheduled'),
                      m.conflict && tr('An attendee has an overlapping interview.'),
                    ]
                      .filter(Boolean)
                      .join(', ');
                    return (
                      <button
                        type="button"
                        key={m.id}
                        className="appointment"
                        draggable={!!move && canMoveMeeting(m)}
                        onDragStart={e=>{
                          dragged.current=m;
                          e.dataTransfer.setData('text/plain',m.id);
                          e.dataTransfer.effectAllowed='move';
                        }}
                        onDragEnd={()=>{dragged.current=null}}
                        title={info}
                        aria-label={info}
                        data-outcome={m.status}
                        data-conflict={m.conflict}
                        aria-pressed={m.selected}
                        style={{
                          top: top * 1.2,
                          height: (bottom - top) * 1.2 - 1,
                          left: `${lane * width}%`,
                          width: `calc(${width}% - 2px)`,
                        }}
                        onClick={() => select(m.id)}
                      >
                        <strong>
                          {m.conflict && '⚠ '}
                          {m.invitation?.subject || m.name}
                        </strong>
                        <span>{label}</span>
                        <span>
                          {m.status && m.status !== 'Scheduled'
                            ? tr(m.status)
                            : m.title || m.jobTitle}
                        </span>
                      </button>
                    );
                  })}
                  {key === date() && (
                    <div
                      className="timeNow"
                      style={{ top: (now.getHours() * 60 + now.getMinutes()) * 1.2 }}
                    />
                  )}
                </div>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
export function Calendar({ list, d, select, booking }) {
  const { route, go, canBook } = d;
  const { tr, locale, lang } = useLanguage();
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  const span = ['day', 'work', 'month'].includes(route.span) ? route.span : 'week';
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(route.month) ? `${route.month}-01` : date();
  const focus =
    /^20\d\d-\d\d-\d\d$/.test(route.day) && dayOf(at(route.day)) === route.day ? route.day : month;
  const first = add(focus, -at(focus).getDay());
  const days =
    span === 'month'
      ? monthDays(focus)
      : span === 'day'
        ? [focus]
        : range(span === 'work' ? 5 : 7).map((i) => add(first, i + (span === 'work' ? 1 : 0)));
  const [mini, setMini] = React.useState(null);
  const [hide, toggle] = React.useState(() => window.innerWidth < 960);
  const [picker, pick] = React.useState(false);
  const [newMenu, setNewMenu] = React.useState(false);
  const [nowMenu, instant] = React.useState(false);
  const [more, options] = React.useState(false);
  const [adding, setAdding] = React.useState(false);
  const [extra, setExtra] = React.useState(() =>
    d.people.filter((p) => route.calendars?.split(',').includes(p.id)).map((p) => p.id),
  );
  const cursor = mini || focus;
  const monthLabel = (k) =>
    lang === 'vi'
      ? `Tháng ${at(k).getMonth() + 1}/${at(k).getFullYear()}`
      : at(k).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const jump = (day, view = span) => {
    go({ day, month: null, span: view, booked: null });
    setMini(null);
    pick(false);
  };
  const shift = (n) =>
    jump(span === 'month' ? add(focus, 0, n) : add(focus, span === 'day' ? n : n * 7));
  const book = canBook
    ? (key, time, platform) => {
        setNewMenu(false);
        const start = `${key}T${time || '09:00'}`;
        const next = new Date(Math.ceil((Date.now() + 60000) / 1800000) * 1800000);
        go({
          modal: 'schedule', appointment:null,
          platform,
          id: null,
          slot: Date.parse(start) > Date.now() ? start : `${dayOf(next)}T${clock(next)}`,
        });
      }
    : null;
  const people = new Map(
    d.meetings.flatMap((m) => (m.panel || []).map((p) => [p.user_id, p.display_name])),
  );
  const selected = route.calendars?.split(',') || ['all'];
  const filter = (ids) => d.filt('calendars', ids.length ? ids.join(',') : 'none');
  const conflicts = React.useMemo(() => conflictingIds(d.meetings), [d.meetings]);
  const shown = list
    .filter((m) => selected.includes('all') || m.panel?.some((p) => selected.includes(p.user_id)))
    .map((m) => ({
      ...m,
      jobTitle: d.position(m).title,
      conflict: conflicts.has(m.id),
      selected: m.id === route.appointment || booking?.id === m.id,
    }));
  const pool = d.people.filter((p) => !people.has(p.id) && !extra.includes(p.id));
  const label =
    span === 'month'
      ? monthLabel(focus)
      : new Intl.DateTimeFormat(locale, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).formatRange(at(days[0]), at(days.at(-1)));
  return (
    <div className="calendarFrame">
      <div className="weekBar">
        <button
          type="button"
          aria-label={tr('Calendar sidebar')}
          aria-expanded={!hide}
          onClick={() => toggle(!hide)}
        >
          <PanelLeft />
        </button>
        <button type="button" onClick={() => jump(date())}>
          {tr('Today')}
        </button>
        <button type="button" aria-label={tr('Previous period')} onClick={() => shift(-1)}>
          <ChevronLeft />
        </button>
        <button type="button" aria-label={tr('Next period')} onClick={() => shift(1)}>
          <ChevronRight />
        </button>
        <button
          type="button"
          className="period"
          aria-expanded={picker}
          onClick={() => pick(!picker)}
        >
          {label} ▾
        </button>
        {picker && (
          <input
            type="date"
            aria-label={tr('Go to date')}
            value={focus}
            onChange={(e) => e.target.value && jump(e.target.value)}
          />
        )}
        <select
          value={span}
          aria-label={tr('Calendar view')}
          onChange={(e) => jump(focus, e.target.value)}
        >
          {Object.entries({ day: 'Day', work: 'Work week', week: 'Week', month: 'Month' }).map(
            ([k, v]) => (
              <option key={k} value={k}>
                {tr(v)}
              </option>
            ),
          )}
        </select>
        <button
          type="button"
          aria-label={tr('Calendar options')}
          aria-expanded={more}
          onClick={() => options(!more)}
        >
          <Ellipsis />
        </button>
        {canBook && !d.live && (
          <button type="button" aria-expanded={nowMenu} onClick={() => instant(!nowMenu)}>
            <Video />
            {tr('Meet now')} ▾
          </button>
        )}
        {book && (
          <div className="quickBook">
            <button
              type="button"
              className="primary"
              onClick={() => book(focus < date() ? date(1) : focus)}
            >
              <Plus />
              {tr('Schedule interview')}
            </button>
            {!d.live && (
              <button
                type="button"
                className="primary"
                aria-expanded={newMenu}
                aria-label={tr('Meeting platform')}
                onClick={() => setNewMenu(!newMenu)}
              >
                ▾
              </button>
            )}
          </div>
        )}
      </div>
      {newMenu && book && !d.live && (
        <div className="weekBar">
          {tr('Meeting platform')}
          {Object.entries(platforms).map(([id, name]) => (
            <button
              type="button"
              key={id}
              onClick={() => book(focus < date() ? date(1) : focus, undefined, id)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {more && (
        <div className="weekBar">
          <button
            type="button"
            onClick={() => {
              filter(['all']);
              options(false);
              toggle(false);
            }}
          >
            {tr('Show all calendars')}
          </button>
          <button
            type="button"
            onClick={() => {
              jump(date(), 'day');
              options(false);
            }}
          >
            {tr('Today')}
          </button>
          <span>{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
        </div>
      )}
      {nowMenu && (
        <div className="weekBar">
          {tr('Sample')}
          {Object.entries(platforms).map(([k, name]) => (
            <a
              key={k}
              href={`/?lang=${lang}&role=${encodeURIComponent(route.role || 'ta_manager')}&room=instant-${k}-${crypto.randomUUID()}`}
              target="_blank"
              rel="noreferrer"
            >
              {name} ↗
            </a>
          ))}
        </div>
      )}
      <div className="calendarBody">
        {!hide && (
          <div className="datePane">
            <div className="miniTitle">
              <strong>{monthLabel(cursor)}</strong>
              {[
                [-1, 'Previous month', ChevronLeft],
                [1, 'Next month', ChevronRight],
              ].map(([n, t, Icon]) => (
                <button
                  type="button"
                  key={n}
                  aria-label={tr(t)}
                  onClick={() => setMini(add(cursor, 0, n))}
                >
                  <Icon />
                </button>
              ))}
            </div>
            <div className="miniGrid">
              {range(7).map((i) => (
                <small key={i}>
                  {lang === 'vi'
                    ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][i]
                    : at(add(first, i)).toLocaleDateString(locale, { weekday: 'short' })}
                </small>
              ))}
              {monthDays(cursor).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={k}
                  aria-pressed={span === 'month' ? k === focus : days.includes(k)}
                  aria-current={k === date() ? 'date' : undefined}
                  data-outside={at(k).getMonth() !== at(cursor).getMonth()}
                  onClick={() =>
                    jump(
                      k,
                      span === 'month'
                        ? 'day'
                        : span === 'work' && [0, 6].includes(at(k).getDay())
                          ? 'week'
                          : span,
                    )
                  }
                >
                  {at(k).getDate()}
                </button>
              ))}
            </div>
            <details open>
              <summary>{tr('My calendars')}</summary>
              {[
                ['all', tr('All interviews')],
                ...people,
                ...extra
                  .filter((id) => !people.has(id))
                  .map((id) => [id, d.people.find((p) => p.id === id)?.name]),
              ].map(([id, name]) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(id)}
                    onChange={(e) =>
                      filter(
                        e.target.checked
                          ? id === 'all'
                            ? ['all']
                            : [...selected.filter((k) => k !== 'all' && k !== 'none'), id]
                          : selected.filter((k) => k !== id),
                      )
                    }
                  />
                  {name}
                </label>
              ))}
            </details>
            {pool.length > 0 && (
              <button type="button" className="link" onClick={() => setAdding(!adding)}>
                <Plus />
                {tr('Add calendar')}
              </button>
            )}
            {adding && pool.length > 0 && (
              <select
                aria-label={tr('Add interviewer')}
                value=""
                onChange={(e) => {
                  setExtra([...extra, e.target.value]);
                  filter([e.target.value]);
                  setAdding(false);
                }}
              >
                <option disabled value="">
                  {tr('Add interviewer')}
                </option>
                {pool.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="link" onClick={() => filter(['all'])}>
              {tr('Show all calendars')}
            </button>
          </div>
        )}
        <div className="calendarMain">
          {!shown.some((m) => days.includes(dayOf(m.meeting))) && (
            <small className="noEvents">{tr('No interviews in this view.')}</small>
          )}
          {span !== 'month' ? (
            <Grid
              list={shown}
              days={days}
              focus={focus}
              select={select}
              move={canBook && !d.live ? async (m,slot)=>{
                if(m.meeting===slot) return;
                let roomId;
                await d.write('Interview rescheduled',db=>{roomId=moveMeeting(db,m,slot)},
                  ()=>go({day:slot.slice(0,10),booked:roomId,updated:1}));
              } : null}
              book={book}
              now={now}
              showDay={(key) => jump(key, 'day')}
              scrollTo={booking?.meeting}
            />
          ) : (
            <div className="monthscroll">
              <table className="month" aria-label={tr('Interview schedule')}>
                <thead>
                  <tr>
                    {days.slice(0, 7).map((k) => (
                      <th key={k}>{at(k).toLocaleDateString(locale, { weekday: 'short' })}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {range(days.length / 7).map((i) => (
                    <tr key={days[i * 7]}>
                      {days.slice(i * 7, i * 7 + 7).map((k) => (
                        <td
                          key={k}
                          onClick={e=>{if(e.target===e.currentTarget && k>=date()) book?.(k);}}
                          className={at(k).getMonth() !== at(focus).getMonth() ? 'outside' : ''}
                        >
                          <button type="button" className="link" onClick={() => jump(k, 'day')}>
                            {at(k).getDate()}
                          </button>
                          {shown
                            .filter((m) => dayOf(m.meeting) === k)
                            .map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                className="appointment"
                                data-outcome={m.status}
                                data-conflict={m.conflict}
                                aria-pressed={m.selected}
                                onClick={() => select(m.id)}
                              >
                                {m.conflict && '⚠ '}
                                {clock(m.meeting)} {m.invitation?.subject || m.name}
                              </button>
                            ))}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
