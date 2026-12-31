import {calendarFile as invitationFile, invitationPayload} from './invitation.js';
import { Copy, Download, Video } from 'lucide-react';
import React from 'react';
import { useLanguage } from './i18n.js';

export const platforms = { meet: 'Google Meet', teams: 'Microsoft Teams' };
const active = (m) => !m.status || m.status === 'Scheduled';
export function roomUrl(m, lang, roleId) {
  if (!active(m) || m.provider === 'onsite') return '';
  if (m.roomId)
    return `${location.origin}/?${new URLSearchParams({ room: m.roomId, lang, role: roleId || 'ta_manager' })}`;
  try {
    const u = new URL(m.link);
    if (
      u.protocol === 'https:' &&
      ['teams.microsoft.com', 'teams.cloud.microsoft', 'meet.google.com'].includes(u.host) &&
      !u.username &&
      !u.password
    )
      return u.href;
  } catch {}
  return '';
}
function calendarFile(m, url) {
  if (m.invitation?.subject)
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(invitationFile(invitationPayload(m)));
  const stamp = (t) => `${new Date(t).toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
  const from = Date.parse(m.meeting);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SETA//Hiring//EN',
    'BEGIN:VEVENT',
    `UID:${m.roomId || m.id}@hiring.local`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(from)}`,
    `DTEND:${stamp(from + 60000 * (m.duration || 60))}`,
    `SUMMARY:${m.roomId ? '[Demo] ' : ''}Interview`,
    `URL:${url}`,
    `DESCRIPTION:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}
export function Room({ m, roleId, detail = false, compact = false, hideDownload = false }) {
  const { tr, lang } = useLanguage();
  const [status, set] = React.useState('');
  const url = roomUrl(m, lang, roleId);
  const name =
    platforms[m.provider] ||
    (url
      ? url.includes('meet.google.com')
        ? 'Google Meet'
        : 'Microsoft Teams'
      : m.mode === 'onsite' || m.provider === 'onsite'
        ? tr('Onsite')
        : '—');
  if (!url)
    return (
      <span>
        {name} {m.location} {m.status && !active(m) ? tr(m.status) : ''}
      </span>
    );
  const link = (
    <a
      className="join"
      onClick={(e) => e.stopPropagation()}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Video size={15} />
      {compact ? (m.roomId ? tr('Open demo room') : lang === 'vi' ? 'Tham gia phỏng vấn' : 'Join interview') :
        tr(m.roomId ? 'Open demo room' : 'Join room') + ' (' + name + ')'}
    </a>
  );
  if (!detail) return link;
  return (
    <div className="roomActions">
      {link}
      {(!compact || status.startsWith('Select')) &&
        <input aria-label={tr('Room link')} readOnly value={url} onFocus={(e) => e.target.select()} />}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set('Copied');
          } catch {
            set('Select the link to copy it manually.');
          }
        }}
      >
        <Copy />
        {tr('Copy link')}
      </button>
      {!hideDownload && <a className="join" download="interview.ics" href={calendarFile(m, url)}>
        <Download size={15} />
        {compact ? (lang === 'vi' ? 'Tải lịch' : 'Download calendar') : tr('Add to calendar')}
      </a>}
      {status && <small role="status">{tr(status)}</small>}
      {!compact && m.roomId && (
        <small>{lang === 'vi' ? 'Phòng mẫu chỉ mở được trên trình duyệt này.' : 'This demo room only works in this browser.'}</small>
      )}
    </div>
  );
}
export function Lobby({ d }) {
  const { tr, locale, dateTime } = useLanguage();
  const [joined, set] = React.useState(false);
  const token = d.route.room;
  const m = d.meetings.find((x) => x.provider !== 'onsite' && x.roomId === token);
  const instant = /^instant-(meet|teams)-[\da-f-]{36}$/.test(token);
  const name = platforms[instant ? token.split('-')[1] : m?.provider];
  return (
    <main className="lobby">
      <section className="panel">
        <small>SETA ({tr('Sample')})</small>
        <h1>{name || tr('Room unavailable')}</h1>
        {m && (
          <p>
            {dateTime(m.meeting)}{' '}
            ({m.duration || 60} {tr('min')})
          </p>
        )}
        {instant || (m && active(m)) ? (
          <>
            <div className="preview">
              <Video size={34} />
              {tr(joined ? 'In the demo room' : 'Camera and microphone off')}
            </div>
            <p>{tr('Simulation only. No audio or video is transmitted.')}</p>
            <button type="button" className="primary" onClick={() => set(!joined)}>
              {tr(joined ? 'Leave room' : 'Join simulation')}
            </button>
          </>
        ) : (
          <p>{tr('This interview has ended or is unavailable in this browser.')}</p>
        )}
        <a
          href={
            '/interviews?view=calendar&lang=' +
            d.route.lang +
            '&role=' +
            encodeURIComponent(d.route.role || 'ta_manager') +
            (m ? `&day=${m.meeting.slice(0, 10)}` : '')
          }
        >
          {tr('Interview schedule')}
        </a>
      </section>
    </main>
  );
}
