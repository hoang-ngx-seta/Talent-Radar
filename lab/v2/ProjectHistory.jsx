import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date } from './model.js';
import { plus } from './capacity.js';
import { entries, experience, mayReview, ownHistory, periodsFor, recordProject, scopedHistory } from './projectHistory.js';
import './projectHistory.css';

export function historyPeople(a) {
  return a.data.people.filter(p=>ownHistory(a,p) || a.can('verifyProject') || a.can('ta') || a.can('budget'))
    .map(p=>scopedHistory(p,a.data.jobs,a.fullHistory || ownHistory(a,p)));
}
export function ProjectHistory({d}) {
  const {lang,fmt} = useLanguage();
  const t = (vi,en)=>lang==='vi'?vi:en;
  const a = d.access, people = historyPeople(a);
  const [id,choose] = useState(d.route.id);
  const p = people.find(x=>x.id===id) || people[0];
  const [draft,edit] = useState(null);
  if (!p) return null;
  const self = ownHistory(a,p), periods = periodsFor(p), rows = entries(p);
  const allocation = periods.find(x=>x.id===draft?.source);
  const labels = {pending:t('Chờ xác minh','Pending review'),verified:t('Đã xác minh','Verified'),returned:t('Cần bổ sung','Changes requested')};
  const save = input => d.write(t('Đã lưu lịch sử dự án','Project history saved'),
    db=>recordProject(db.people.find(x=>x.id===p.id),a,input),()=>edit(null));
  const history = experience(p);
  const max = allocation?.end || (p.joinDate ? plus(p.joinDate,-1) : date());
  return <div className="projectLog">
    {people.length>1 && <label>{t('Nhân sự','Employee')}
      <select value={p.id} onChange={e=>{choose(e.target.value);edit(null)}}>
        {people.map(x=><option key={x.id} value={x.id}>{x.name} · {entries(x).filter(y=>y.state==='pending').length} {t('chờ xác minh','pending')}</option>)}
      </select></label>}
    {draft ? <form key={draft.id} onSubmit={e=>{
      e.preventDefault();
      const data=Object.fromEntries(new FormData(e.currentTarget));
      save({...data,id:draft.id,source:draft.source,sponsor:draft.sponsor || data.sponsor,
        skills:data.skills.split(','),state:'pending'});
    }}>
      <h3>{allocation?.project || t('Dự án trước khi gia nhập','Previous employment')}</h3>
      {!allocation && <>
        <label>{t('Tên dự án','Project')}<input required name="project" defaultValue={draft.project}/></label>
        {!draft.author && !!periods.length && <label>{t('Gửi người phụ trách dự án','Reviewing project')}
          <select name="sponsor">{periods.map(x=><option key={x.id} value={x.id}>{x.project} · {fmt(x.start)}</option>)}</select>
        </label>}
        {!periods.length && <small>{t('Gửi người xác minh cấp công ty','For company-wide review')}</small>}
        <label>{t('Công suất (%)','Allocation (%)')}<input required name="pct" type="number" min="1" max="100" defaultValue={draft.pct || 100}/></label>
      </>}
      <div className="projectDates">{['start','end'].map((key,i)=><label key={key}>
        {i?t('Đến ngày','Through'):t('Từ ngày','From')}
        <input required type="date" min={allocation?.start || '1900-01-01'} max={max} name={key}
          defaultValue={draft[key] || allocation?.[key]}/>
      </label>)}</div>
      {[
        ['role',t('Vai trò trong giai đoạn này','Role in this period')],
        ['domain',t('Lĩnh vực','Domain')],
        ['work',t('Công việc đã thực hiện','Work performed')],
        ['skills',t('Công nghệ thực dùng, cách nhau bằng dấu phẩy','Technologies used, comma separated')],
        ['evidence',t('Căn cứ xác minh (sản phẩm, tài liệu hoặc mã công việc)','Evidence (deliverable, document or ticket)')],
      ].map(([key,label])=><label key={key}>{label}
        <input name={key} required pattern=".*\S.*" maxLength={500}
          defaultValue={draft[key] ?? (key==='role'?allocation?.role:'')}/>
      </label>)}
      <div className="radarLine"><button className="primary">{t('Gửi xác minh','Submit for review')}</button>
        <button type="button" onClick={()=>edit(null)}>{t('Hủy','Cancel')}</button></div>
    </form> : <>
      <div className="radarLine"><h3>{p.name}</h3>
        {self && <button onClick={()=>edit({id:crypto.randomUUID()})}>{t('Thêm dự án trước khi gia nhập','Add previous project')}</button>}</div>
      {!!history.length && <section><h3>{t('Kinh nghiệm đã xác minh','Verified experience')}</h3>
        {history.map(x=><p key={x.skill}><strong>{x.skill}</strong> · {x.months} {t('tháng có sử dụng','active months')} · {x.effortDays} {t('ngày quy đổi','FTE days')} · {t('Gần nhất','Last used')} {fmt(x.last)}</p>)}
      </section>}
      <h3>{t('Phân bổ đã bắt đầu','Started assignments')}</h3>
      {!periods.length && <small>{t('Chưa có phân bổ trong phạm vi xem','No visible assignments')}</small>}
      {periods.map(x=><section key={x.id}>
        <strong>{x.project} · {x.pct}%</strong>
        <p>{x.role || p.title} · {fmt(x.start)} – {fmt(x.end)}</p>
        {x.work && <p>{x.work}</p>}
        {self && <button onClick={()=>edit({id:crypto.randomUUID(),source:x.id})}>{t('Khai giai đoạn làm việc','Add work period')}</button>}
      </section>)}
      <h3>{t('Các giai đoạn đã khai','Reported work periods')}</h3>
      {!rows.length && <small>{t('Chưa có khai báo','No submissions')}</small>}
      {rows.reverse().map(e=><section key={e.id}>
        <strong>{e.project} · {e.role}</strong>
        <p>{e.source?t('Phân bổ nội bộ','Internal'):t('Trước khi gia nhập','Previous employment')} · {fmt(e.start)} – {fmt(e.end)} · {e.pct}%</p>
        <p>{e.domain} · {e.skills.join(', ')}</p><p>{e.work}</p>
        <p>{t('Căn cứ','Evidence')} · {e.evidence}</p>
        <b>{labels[e.state]}</b> · {e.name} · {fmt(e.day)}
        {e.reason && <p>{e.reason}</p>}
        <details><summary>{t('Lịch sử xử lý','Review history')}</summary>
          {e.revisions.map((x,i)=><p key={i}>{fmt(x.day)} · {x.name} · {labels[x.state]} {x.reason || [x.role,x.work,x.skills.join(', '),x.evidence].join(' · ')}</p>)}
        </details>
        {self && e.state==='returned' && <button onClick={()=>edit(e)}>{t('Bổ sung','Revise')}</button>}
        {mayReview(a,p,e) && <form onSubmit={ev=>{
          ev.preventDefault();
          save({id:e.id,state:'returned',reason:ev.currentTarget.elements.reason.value});
        }}>
          <label>{t('Lý do trả lại','Reason for return')}<input required name="reason" pattern=".*\S.*"/></label>
          <div className="radarLine"><button type="button" className="primary" onClick={()=>save({id:e.id,state:'verified'})}>{t('Xác minh','Verify')}</button>
          <button>{t('Trả lại','Return')}</button></div>
        </form>}
      </section>)}
    </>}
  </div>;
}
