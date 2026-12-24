import { nextRound } from './hiringSteps.js';
import { CalendarDays, List, Video } from 'lucide-react';
import React, { useState } from 'react';
import { choices as catalogOptions } from './Intake.jsx';
import { useLanguage } from './i18n.js';
import { date, gap, pendingMove } from './model.js';

import { platforms } from './Rooms.jsx';
const localDay = (d) =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

const pad = (n) => String(n).padStart(2, '0');
export function dayOf(value) {
  const d = new Date(value);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
export const due = (m) =>
  new Date(m.meeting).getTime() + 60000 * (m.duration || 60) < Date.now() &&
  !m.feedback &&
  (!m.status || m.status === 'Scheduled');
export function Views({ d }) {
  const { tr } = useLanguage();
  return (
    <div className="switcher">
      {[
        ['list', List, 'List'],
        ['calendar', CalendarDays, 'Calendar'],
      ].map(([v, Icon, label]) => (
        <button
          type="button"
          key={v}
          aria-pressed={(d.route.view === 'calendar' ? 'calendar' : 'list') === v}
          onClick={() => d.filt('view', v)}
        >
          <Icon />
          {tr(label)}
        </button>
      ))}
    </div>
  );
}
export function Schedule({ d }) {
  const { tr, locale } = useLanguage();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { live, candidates, position, route } = d;
  const options = [...candidates, ...(d.internal || [])].filter((c) =>
    live
      ? c.active && c.stage !== 'Offer'
      : c.consent !== 'Pending' &&
        // Interviews do not wait for a position; an internal move still needs its open one.
        (c.internal
          ? pendingMove(c) && position(c).gate === 'Approved' && gap(position(c)) >= 1
          : !c.pool && !c.reconfirm && !c.standby && ['Attached', 'Screening', 'Interview'].includes(c.stage)),
  );
  const [id, pick] = useState(route.id || options[0]?.id);
  const [providers, setProviders] = useState(live ? null : ['meet', 'teams', 'onsite']);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [provider, choose] = useState(!live && route.platform === 'teams' ? 'teams' : 'meet');
  const [manual, setManual] = useState('');
  const [location, setLocation] = useState('');
  const [reserve, setReserve] = useState(false);
  const [start, change] = useState(route.slot || `${date(1)}T09:00`);
  const [panel, setPanel] = useState(() => {
    if (live || options.find((x) => x.id === (route.id || options[0]?.id))?.internal) return [];
    const selected = d.people.filter((p) => route.calendars?.split(',').includes(p.id));
    return selected.length
      ? selected.map((p) => ({ user_id: p.id, display_name: p.name }))
      : d.people.slice(0, 1).map((p) => ({ user_id: p.id, display_name: p.name }));
  });
  const [term, setTerm] = useState(''),
    [directory, setDirectory] = useState([]),
    [unavailable, setUnavailable] = useState(false);
  React.useEffect(() => {
    if (!live) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(
          `/api/identity/v1/directory?limit=50&search=${encodeURIComponent(term)}`,
          { signal: controller.signal, cache: 'no-store' },
        );
        if (!r.ok) throw Error();
        const result = await r.json();
        if (!controller.signal.aborted) {
          setUnavailable(false);
          setDirectory(result.rows.map((u) => ({ user_id: u.user_id, display_name: u.name })));
        }
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, live]);
  const choices = live
    ? directory
    : d.people
        .filter((p) => p.name.toLowerCase().includes(term.trim().toLowerCase()))
        .map((p) => ({ user_id: p.id, display_name: p.name }));
  const [duration, setDuration] = useState(60);
  const c = options.find((x) => x.id === id);
  React.useEffect(() => {
    if (!live) return;
    let current = true;
    fetch('/api/hiring/v1/interviews/providers', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (current) {
          const list = data?.providers || [];
          setProviders(list);
          choose(list[0] || 'meet');
        }
      })
      .catch(() => {
        if (current) setProviders([]);
      });
    return () => {
      current = false;
    };
  }, [live]);
  if (!options.length || (!live && !c))
    return (
      <>
        <p>{tr('No eligible applications.')}</p>
        <button
          type="button"
          onClick={() => d.nav('candidates', { stage: live ? null : 'Screening' })}
        >
          {tr('Candidates')}
        </button>
      </>
    );
  const manualMode =
    live && provider !== 'onsite' && providers !== null && !providers.includes(provider);
  const validLink = () => {
    try {
      const u = new URL(manual);
      return (
        u.protocol === 'https:' &&
        !u.username &&
        !u.password &&
        u.pathname !== '/' &&
        (provider === 'meet'
          ? u.host === 'meet.google.com'
          : ['teams.microsoft.com', 'teams.cloud.microsoft'].includes(u.host))
      );
    } catch {
      return false;
    }
  };
  const ready =
    (provider === 'onsite'
      ? !!location.trim()
      : manualMode
        ? validLink()
        : providers?.includes(provider)) &&
    panel.length > 0 &&
    !panel.some((p) => p.user_id === c.pid);
  const busyEvents = d.meetings.filter(
    (m) =>
      (!m.status || m.status === 'Scheduled') &&
      ((m.app || m.id) === id ||
        (provider === 'onsite' &&
          reserve &&
          m.invitation?.reserve &&
          location.trim().toLowerCase() === m.location?.trim().toLowerCase()) ||
        (m.internal && (m.pid === c.pid || panel.some((p) => p.user_id === m.pid))) ||
        m.panel?.some((p) => p.user_id === c.pid) ||
        m.panel?.some((person) => panel.some((item) => item.user_id === person.user_id))),
  );
  const overlaps = (t) =>
    busyEvents.find(
      (m) =>
        t < Date.parse(m.meeting) + (m.duration || 60) * 60000 &&
        t + duration * 60000 > Date.parse(m.meeting),
    );
  const conflict = overlaps(Date.parse(start));
  const suggestion = () => {
    if (!conflict || duration < 15 || duration > 240) return null;
    const half = 1800000;
    const from = Math.max(Date.parse(start), Date.now());
    for (let t = (Math.floor(from / half) + 1) * half; t < from + 14 * 86400000; t += half) {
      const day = new Date(t);
      const minutes = day.getHours() * 60 + day.getMinutes();
      if (
        minutes >= 540 &&
        minutes + duration <= 1080 &&
        ![0, 6].includes(day.getDay()) &&
        !d.db?.rules?.holidays?.includes(localDay(day)) &&
        !overlaps(t)
      )
        return day;
    }
    return null;
  };
  const next = suggestion();
  async function submit(e) {
    e.preventDefault();
    if (!ready || busy || !c || conflict) return;
    if (!(Date.parse(start) > Date.now())) return setError('Choose a future time.');
    if (!live) {
      const roomId = crypto.randomUUID();
      const form = new FormData(e.currentTarget);
      const round = form.get('round');
      const j = position(c);
      d.write(
        'Interview scheduled',
        (db) => {
          const x = (c.internal ? db.moves : db.candidates).find((a) => a.id === id);
          x.previousMeetings ??= [];
          // In the application tab, rescheduling has its own action. Booking always adds a round.
          const moved = !d.returnToRounds && (!x.status || x.status === 'Scheduled') &&
            !x.result && !x.recommendation;
          if (x.meeting && !moved)
            x.previousMeetings.push({
              id: crypto.randomUUID(),
              roomId: x.roomId,
              scheduledBy: x.scheduledBy,
              location: x.location,
              invitation: x.invitation || null,
              cardVersion: x.cardVersion,
              criteria: x.criteria,
              cards: x.cards,
              round: x.round,
              recommendation: x.recommendation,
              reminder: x.reminder,
              meeting: x.meeting,
              duration: x.duration,
              provider: x.provider,
              panel: x.panel || [],
              feedback: x.feedback,
              status: x.status || 'Scheduled',
              result: x.result,
              reason: x.reason,
            });
          if (!c.internal && x.stage !== 'Interview') {
            x.history ??= [{ stage: x.stage, at: x.since }];
            x.stage = 'Interview';
            x.since = date();
            x.events.unshift('Moved to Interview');
            x.history.push({ stage: 'Interview', at: date() });
          }
          Object.assign(x, {
            location: provider === 'onsite' ? location.trim() : null,
            invitation: {
              position: form.get('position'),
              type: form.get('interviewType') || form.get('round'),
              contact: form.get('contact'),
              phone: form.get('contactPhone'),
              message: form.get('message'),
              reserve: provider === 'onsite' && reserve,
              survey: form.has('survey'),
              scorecard: form.has('scorecard'),
              invite: form.has('invite'),
              notifyPanel: form.has('notifyPanel'),
            },
            round,
            criteria: j.criteria?.length ? [...j.criteria] : x.skills?.length ? [...x.skills] : ['Overall'],
            cardVersion: j.cardVersion || 1,
            cards: moved ? x.cards || {} : {},
            recommendation: null,
            reminder: Number(form.get('reminder')),
            meeting: start,
            scheduledBy: d.access?.user?.name || d.role,
            roomId,
            duration,
            provider,
            panel,
            feedback: null,
            status: 'Scheduled',
            reason: null,
            result: null,
          });
          x.events.unshift('Interview scheduled');
        },
        () => d.returnToRounds ? d.returnToRounds(id) :
          d.nav('interviews', {
            view: route.view,
            day: start.slice(0, 10),
            month: null,
            booked: roomId,
            span:
              route.span === 'work' && [0, 6].includes(new Date(start).getDay())
                ? 'week'
                : route.span,
          }),
      );
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(
        provider === 'onsite' || manualMode
          ? '/api/hiring/v1/interviews/booking'
          : '/api/hiring/v1/interviews/online',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            application_id: id,
            panel,
            scheduled_at: new Date(start).toISOString(),
            duration_minutes: duration,
            ...(provider === 'onsite'
              ? { mode: 'onsite', note: location.trim() }
              : manualMode
                ? { mode: 'online', meeting_link: manual }
                : { provider, workforce: true }),
          }),
        },
      );
      const result = await res.json();
      if (res.status !== 201 || !result.interview_id) throw Error();
      d.scheduled(start, result.interview_id);
    } catch {
      setError('Could not confirm booking. Check the schedule and provider before retrying.');
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <label>
        {tr('Application')}
        <select
          required
          value={id}
          disabled={!!d.returnToRounds}
          onChange={(e) => {
            const next = options.find((a) => a.id === e.target.value);
            pick(next.id);
            setPanel(panel.filter((p) => p.user_id !== next.pid));
          }}
        >
          {options.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({position(a).title})
            </option>
          ))}
        </select>
      </label>
      <div className="workpair">
        <label>
          {tr('Local time')}
          <input
            title={['Asia/Saigon', 'Asia/Ho_Chi_Minh'].includes(zone) ? tr('Vietnam time (UTC+7)') : zone}
            type="datetime-local"
            required
            value={start}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <label>
          {tr('Duration in minutes')}
          <input
            type="number"
            min="15"
            max="240"
            required
            value={duration || ''}
            onChange={(e) => setDuration(+e.target.value)}
          />
        </label>
      </div>
      <div className="panelPicker">
        <input
          aria-label={tr('Find interviewer')}
          placeholder={tr('Find interviewer')}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <label>
          {tr('Interview panel')}
          <select
            value=""
            onChange={(e) => {
              const chosen = choices.find((x) => x.user_id === e.target.value);
              if (chosen) setPanel([...panel, chosen]);
              setTerm('');
            }}
          >
            <option value="" disabled>
              {tr('Add interviewer')}
            </option>
            {choices
              .filter((x) => x.user_id !== c.pid && !panel.some((y) => y.user_id === x.user_id))
              .map((x) => (
                <option key={x.user_id} value={x.user_id}>
                  {x.display_name}
                </option>
              ))}
          </select>
        </label>
        <div className="row">
          {panel.map((x) => (
            <button
              key={x.user_id}
              type="button"
              onClick={() => setPanel(panel.filter((y) => x.user_id !== y.user_id))}
            >
              {x.display_name} ×
            </button>
          ))}
        </div>
        {unavailable && <small>{tr('Unavailable')}</small>}
      </div>
      {!live && c && (
        <div className="workpair">
          <label>
            {tr('Round')}
            <select key={c.id} name="round" defaultValue={
              d.meetings.find(m => d.returnToRounds && m.id === route.appointment &&
                (m.app || m.id) === c.id && ['Cancelled','NoShow'].includes(m.status))?.round ||
              nextRound(c, position(c)) || c.round}>
              {(position(c).rounds || ['Technical']).map((k) => (
                <option key={k} value={k}>
                  {tr(k)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr('Interview type')}
            <select name="interviewType" defaultValue={c.invitation?.type || ''}>
              <option value="">—</option>
              {catalogOptions(d.db,'Interview type').map(value=><option key={value} value={value}>{tr(value)}</option>)}
            </select>
          </label>
          <label>
            {tr('Reminder hours before interview')}
            <input type="number" min="0" max="168" name="reminder" defaultValue="24" />
          </label>
        </div>
      )}
      <label>
        {tr('Meeting platform')}
        <select value={provider} onChange={(e) => choose(e.target.value)}>
          <option value="onsite">{tr('Onsite')}</option>
          {Object.entries(platforms).map(([key, name]) => (
            <option value={key} key={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {!live && (
        <fieldset className="intake" key={id}>
          <legend>{tr('Interview details')}</legend>
          {/* The position is chosen above and the type follows the round, so neither is asked twice. */}
          <input type="hidden" name="position" value={c.position || position(c).title} />
          <div className="workpair">
            <label>
              {tr('Contact person')}
              <input name="contact" required defaultValue={c.owner || position(c).owner} />
            </label>
            <label>
              {tr('Contact phone')}
              <input
                type="tel"
                required
                name="contactPhone"
                pattern="[0-9+ ]{7,18}"
                defaultValue="0000000000"
              />
            </label>
          </div>
          <label>
            {tr('Interview message')}
            <textarea name="message" />
          </label>
          <small>{tr('Sample contact and notification preferences. No messages sent.')}</small>
          {Object.entries({
            invite: 'Invite candidate',
            notifyPanel: 'Invite panel',
            survey: 'Candidate survey',
            scorecard: 'Send evaluation form',
          }).map(([key, label]) => (
            <label className="row" key={key}>
              <input type="checkbox" name={key} />
              {tr(label)}
            </label>
          ))}
        </fieldset>
      )}
      {!live && provider === 'onsite' && (
        <label className="row">
          <input type="checkbox" checked={reserve} onChange={(e) => setReserve(e.target.checked)} />
          {tr('Reserve room')}
        </label>
      )}
      {manualMode ? (
        <label>
          {tr('Paste an existing meeting link')}
          <input required type="url" value={manual} onChange={(e) => setManual(e.target.value)} />
          <small>{tr('Automatic room creation is unavailable.')}</small>
        </label>
      ) : provider === 'onsite' ? (
        <label>
          {tr('Location')}
          <input
            required
            list={live ? undefined : 'rooms'}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          {!live && (
            <datalist id="rooms">
              {catalogOptions(d.db, 'Interview room').map((k) => (
                <option key={k}>{k}</option>
              ))}
            </datalist>
          )}
        </label>
      ) : (
        <p>
          {tr(
            !live
              ? 'Demo link works in this browser only. No invitations sent.'
              : providers === null
                ? 'Checking connection…'
                : !panel.length
                  ? 'Add interviewer'
                  : !ready
                    ? 'Provider not configured. Ask the administrator to connect the organizer account.'
                    : 'Creates a real room and saves the interview. Invitations are not sent.',
          )}
        </p>
      )}
      {conflict && (
        <div>
          <p role="alert">
            {tr(
              provider === 'onsite' &&
                reserve &&
                conflict.invitation?.reserve &&
                conflict.location?.trim().toLowerCase() === location.trim().toLowerCase()
                ? 'Room already reserved.'
                : 'An attendee has an overlapping interview.',
            )}{' '}
            {new Date(conflict.meeting).toLocaleString(locale, {
              dateStyle: 'short',
              timeStyle: 'short',
            })}{' '}
            ({conflict.duration || 60} {tr('min')})
          </p>
          {next && (
            <button
              className="link"
              type="button"
              onClick={() => {
                change(`${dayOf(next)}T${next.toTimeString().slice(0, 5)}`);
                setError('');
              }}
            >
              {tr('Next available time')}{' '}
              {next.toLocaleString(locale, {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </button>
          )}
        </div>
      )}
      {error && <p role="alert">{tr(error)}</p>}
      {/* A locked button says what is still missing. */}
      {c && !busy && (!ready || conflict) && (
        <small id="scheduleNeed" className="lockNote">
          {tr(
            conflict
              ? 'This time overlaps another interview.'
              : !panel.length
                ? 'Add at least one interviewer.'
                : panel.some((p) => p.user_id === c.pid)
                  ? 'The candidate cannot sit on their own panel.'
                  : provider === 'onsite'
                    ? 'Enter the room or address.'
                    : manualMode
                      ? 'Enter a valid meeting link.'
                      : 'Choose a meeting tool.',
          )}
        </small>
      )}
      <button
        type="submit"
        disabled={!c || busy || !ready || conflict}
        aria-describedby={c && !busy && (!ready || conflict) ? 'scheduleNeed' : undefined}
        className="primary"
      >
        <Video />
        {tr(
          busy
            ? 'Creating room…'
            : live
              ? provider === 'onsite' || manualMode
                ? 'Save interview'
                : 'Create room and schedule'
              : 'Save sample interview',
        )}
      </button>
    </form>
  );
}
