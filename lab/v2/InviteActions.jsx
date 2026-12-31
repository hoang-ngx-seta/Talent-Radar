import React, {useState} from 'react';
import {calendarFile,mailText,invitationPayload} from './invitation.js';

export function InviteActions({booking,vi}){
  const [status,set]=useState('');
  const t=(a,b)=>vi?a:b;
  const details=booking.invitation;
  if(!details?.subject) return null;
  if (booking.status && !['Scheduled','Cancelled'].includes(booking.status)) return null;
  const payload=invitationPayload(booking);
  const cancel=payload.cancelled;
  if (cancel) payload.subject=t('Đã hủy · ','Cancelled · ')+payload.subject;
  async function send(){
    set('busy');
    try {
      const res=await fetch('/interview-mail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      set(res.status===202?'sent':res.status===503?'offline':'error');
    } catch {set('error');}
  }
  return <div className="inviteActions">
    <strong>{payload.subject}</strong>
    <a download="interview.ics" href={'data:text/calendar;charset=utf-8,'+encodeURIComponent(calendarFile(payload))}>{cancel?t('Tải tệp hủy lịch','Download cancellation'):t('Tải lịch','Download calendar file')}</a>
    {payload.email.length>0 && Date.parse(payload.start)>Date.now() && <>
      <span>{payload.email.join(', ')}</span>
      <button type="button" disabled={['sent','busy'].includes(status)} onClick={send}>
        {status==='sent'?t('Đã chuyển cho Microsoft','Accepted by Microsoft'):cancel?t('Gửi email hủy lịch','Send cancellation email'):t('Gửi email mời','Send invitation email')}
      </button>
      <a href={'mailto:?bcc='+encodeURIComponent(payload.email.join(','))+'&subject='+encodeURIComponent(payload.subject)+'&body='+encodeURIComponent(mailText(payload))}>{t('Mở ứng dụng email','Open mail app')}</a>
      <small role="status">{status==='offline'?t('Đã lưu lịch. Chưa kết nối email, thư chưa gửi.','Saved. Email is not connected. No mail sent.'):
        status==='error'?t('Chưa xác nhận được kết quả gửi. Kiểm tra thư đã gửi trước khi thử lại.','Check sent mail before retrying.'):
        !status?t('Thư chỉ gửi đến các địa chỉ trên khi bấm gửi.','Only the listed addresses will receive email when you click send.'):''}</small>
    </>}
  </div>;
}
