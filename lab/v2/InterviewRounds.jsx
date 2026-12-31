import {interviewName} from './roundCredit.js';
import React, { useEffect, useId, useState } from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { useLanguage } from './i18n.js';
import { Room, platforms, roomUrl } from './Rooms.jsx';

const validScore = n => Number.isInteger(n) && n >= 1 && n <= 5;
function Council({ meeting: m, panel, pending }) {
  const { tr, lang, locale } = useLanguage();
  const vi = lang === 'vi';
  const cards = panel.map(p => m.cards?.[p.user_id]);
  const ratings = cards.map(c => c?.rating).filter(validScore);
  if (!cards.some(Boolean) && !pending) return null;
  const complete = ratings.length === panel.length && panel.length > 0;
  return <>
    {panel.length > 0 && <div className="irCouncil">
      <h3>{vi ? 'Đánh giá của hội đồng' : 'Panel assessment'}</h3>
      <table>
        <thead><tr>
          <th>{vi ? 'Người đánh giá' : 'Reviewer'}</th><th>{vi ? 'Điểm' : 'Score'}</th>
          <th>{tr('Recommendation')}</th><th>{vi ? 'Nhận xét' : 'Comments'}</th>
        </tr></thead>
        <tbody>{panel.map((p,i) => {
          const card = cards[i];
          return <tr key={p.user_id}>
            <td>{p.display_name}</td>
            <td>{validScore(card?.rating) ? card.rating * 20 + ' / 100' : '—'}</td>
            <td>{card ? tr(card.recommendation || card.result || '—') : (vi ? 'Chờ đánh giá' : 'Pending')}</td>
            <td>{card ? <details>
              <summary>{vi ? 'Xem nhận xét' : 'View comments'}</summary>
              {card.scores?.map((s,j) => <div key={j}>
                <b>{tr(s.criterion)} {validScore(s.rating) && s.rating * 20 + '/100'}</b>
                <p>{s.evidence}</p>
              </div>)}
              {card.transcript && <p>{card.transcript}</p>}
            </details> : '—'}</td>
          </tr>;
        })}</tbody>
        {complete && <tfoot><tr><th>{vi ? 'Trung bình' : 'Average'}</th>
          <td>{(ratings.reduce((a,b) => a+b,0)*20/panel.length).toLocaleString(locale,{maximumFractionDigits:1})} / 100</td>
          <td colSpan={2}>{tr(m.recommendation || m.result || '—')}</td></tr></tfoot>}
      </table>
    </div>}
  </>;
}

function RoundMenu({ m, options, onAction }) {
  const { lang, tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const vi = lang === 'vi';
  if (!options.length) return null;
  return <div className="irMenu" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e => {
    if (open && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      e.currentTarget.querySelector('button').focus();
    }
  }}>
    <button type="button" className="icon" aria-expanded={open}
      aria-label={(vi ? 'Tùy chọn' : 'Options') + ' ' + (m.round?interviewName(m.round,lang):tr('Interview'))}
      onClick={() => setOpen(!open)}><MoreHorizontal size={18}/></button>
    {open && <div className="irChoices">{options.map(([key,label]) =>
      <button type="button" key={key} onClick={() => {setOpen(false); onAction(m,key);}}>{label}</button>
    )}</div>}
  </div>;
}

function Round({ m, expanded, toggle, role, canManage, canBook, canScore, canFeedback, live, openRound, now }) {
  const { lang, locale, tr } = useLanguage();
  const vi = lang === 'vi', id = useId();
  const scheduled = !m.status || m.status === 'Scheduled';
  const start = new Date(m.meeting), duration = Number(m.duration) || 60;
  const end = new Date(+start + duration*60000);
  const time = date => date.toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit',hour12:false});
  const panel = m.panel || [];
  const pending = scheduled && end <= now;
  const started = scheduled && start <= now;
  const allScored = panel.length > 0 && panel.every(p => validScore(m.cards?.[p.user_id]?.rating));
  const options = [];
  if (scheduled && canManage) {
    options.push(['reschedule',vi?'Đổi lịch':'Reschedule'],['cancel',vi?'Hủy lịch':'Cancel interview']);
    if (started) options.push(['no-show',tr('no-show')]);
  }
  if (canBook && ['Cancelled','NoShow'].includes(m.status)) options.push(['book',vi?'Đặt lại lịch':'Book again']);
  const score = started && (live ? canManage : canScore?.(m) || (canManage && allScored));
  const status = !scheduled ? tr(m.status) : allScored ? tr('Scorecards complete')
    : pending ? (vi ? 'Chờ đánh giá' : 'Awaiting review')
    : started ? (vi ? 'Đang diễn ra' : 'In progress') : tr('Scheduled');
  const onsite = m.provider === 'onsite' || m.mode === 'onsite';
  const url = roomUrl(m,lang,role);
  const platform = platforms[m.provider] || (url && !m.roomId ? (url.includes('meet.google.com') ? 'Google Meet' : 'Microsoft Teams') : null);
  const facts = [
    [vi ? 'Người phỏng vấn' : 'Interviewers', panel.map(p => p.display_name).join(', ')],
    [vi ? 'Hình thức' : 'Format', onsite ? tr('Onsite') : url || platform || m.mode === 'online' ? (vi ? 'Trực tuyến' : 'Online') : null],
    onsite ? [vi ? 'Địa điểm' : 'Location', m.location] : [vi ? 'Nền tảng' : 'Platform', platform],
    [vi ? 'Người tạo lịch' : 'Scheduled by', tr(m.scheduledBy)],
    [vi ? 'Thời lượng' : 'Duration', duration + ' ' + tr('min')],
    [vi ? 'Múi giờ' : 'Time zone', new Intl.DateTimeFormat('en',{timeZoneName:'shortOffset'}).formatToParts(start).find(x=>x.type==='timeZoneName')?.value],
  ];
  return <div className="irRound">
    <button className="irGrid irToggle" type="button" aria-expanded={expanded} aria-controls={id} onClick={toggle}>
      <strong><ChevronRight size={16} aria-hidden />{(m.round?interviewName(m.round,lang):tr(m.invitation?.type || 'Interview'))}</strong>
      <span>{start.toLocaleDateString(locale,{day:'2-digit',month:'2-digit',year:'numeric'})}</span>
      <span>{time(start)} – {time(end)}</span>
      <span className="irStatus" data-state={pending?'pending':m.status || 'Scheduled'}>{status}</span>
    </button>
    <RoundMenu m={m} options={options} onAction={openRound}/>
    <div id={id} hidden={!expanded}>
      {expanded && <div className="irBody">
        <dl>{facts.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
        {url && !onsite && !pending && <Room compact detail roleId={role} m={m} />}
        {m.reason && <p>{m.reason}</p>}
        <Council meeting={m} panel={panel} pending={pending && !live}/>
        {m.feedback && !(m.status==='Completed' && panel.some(p=>m.cards?.[p.user_id]?.scores?.length)) &&
          <div><h3>{tr('Panel feedback')}</h3><p>{m.feedback}</p></div>}
        {(score || (scheduled && canFeedback)) && <div className="irTools">
          {score && <button type="button" className="primary" onClick={()=>openRound(m, live?'complete':'score')}>
            {allScored && canManage ? tr('Complete round') : vi ? 'Ghi đánh giá' : 'Review scorecards'}
          </button>}
          {scheduled && canFeedback &&
            <button type="button" onClick={()=>openRound(m,'feedback')}>{tr('Panel feedback')}</button>}
        </div>}
        {!scheduled && m.result && <dl><div><dt>{tr('Result')}</dt><dd>{tr(m.result)}</dd></div></dl>}
      </div>}
    </div>
  </div>;
}

export function InterviewRounds({ appointments, role, booking, initial, ...permissions }) {
  const [now,setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const { lang, tr } = useLanguage();
  const vi = lang === 'vi';
  const [selected, select] = useState(initial);
  const active = selected === undefined ? appointments[0]?.id : selected;
  return <div className="ir">
    <div className="irTitle"><h2>{vi ? 'Lịch phỏng vấn' : 'Interview schedule'}</h2>
      {booking?.(appointments.find(m=>m.id===active))}
    </div>
    {!appointments.length ? <p>{vi ? 'Chưa có lịch phỏng vấn' : 'No interviews scheduled.'}</p> :
      <div className="irList">
        <div className="irGrid irHead"><span>{tr('Round')}</span><span>{vi?'Ngày':'Date'}</span>
          <span>{vi?'Thời gian':'Time'}</span><span>{vi?'Trạng thái':'Status'}</span></div>
        {appointments.map(m => <Round key={m.id} m={m} role={role} expanded={active===m.id}
          toggle={()=>select(active===m.id ? null : m.id)} now={now} {...permissions} />)}
      </div>}
  </div>;
}
