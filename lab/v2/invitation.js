const stamp = date => new Date(date).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
const escape = text => text.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
const end = (start,duration) => new Date(Date.parse(start)+duration*60000);
export function invitationPayload(booking) {
  const details = booking.invitation;
  const cancelled = booking.status === 'Cancelled';
  return {
    subject: details.subject, message: cancelled ? '' : details.message || '',
    email: details.email || [], start: new Date(booking.meeting).toISOString(),
    duration: booking.duration || 60, location: booking.location || details.url || '',
    uid: booking.roomId || booking.id, sequence: details.sequence || 0, cancelled,
  };
}
export function calendarFile({subject,message,start,duration,location,uid,sequence,cancelled}){
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Talent Radar//Interviews//EN',...(cancelled?['METHOD:CANCEL']:[]),'BEGIN:VEVENT',
    ...(cancelled?['STATUS:CANCELLED']:[]),
    'UID:'+uid+'@talent-radar','SEQUENCE:'+sequence,'DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),
    'DTEND:'+stamp(end(start,duration)),'SUMMARY:'+escape(subject),'DESCRIPTION:'+escape(message),
    'LOCATION:'+escape(location),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function mailText({message,start,duration,location}){
  const format=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'});
  return [message,format.formatRange(new Date(start),end(start,duration))+' (GMT+7)',location].filter(Boolean).join('\n\n');
}
