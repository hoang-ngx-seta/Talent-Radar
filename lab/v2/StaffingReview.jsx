import React from 'react';
import {useLanguage} from './i18n.js';
import {feedback,assignedRecruiter,endorse,endorsed} from './staffingReview.js';

export function StaffingReview({d}){
  const vi=useLanguage().lang==='vi';
  return d.access.data.jobs.flatMap(j=>{
    const ta=j.gate==='TA Manager' && j.requesterId && assignedRecruiter(d.access,j);
    const hm=j.gate==='CPO' && d.access.identity===j.requesterId && d.access.forJob(j).can('endorse');
    return (ta?[null]:hm?(j.selected||[]).filter(id=>!endorsed(j,id)):[]).map(id=>{
      const person=d.access.data.people.find(p=>p.id===id);
      return <form className="panel" key={j.id+'-'+id} onSubmit={e=>{
        e.preventDefault();
        const kind=e.nativeEvent.submitter?.value;
        if(!kind)return;
        const reason=e.currentTarget.elements.note.value;
        d.write(j.title,db=>{
          const job=db.jobs.find(x=>x.id===j.id);
          if(ta)feedback(job,d.access,kind,reason);
          else endorse(job,d.access,id,reason,kind==='yes');
        });
      }}>
        <h3>{j.title} · {j.client}</h3>
        {id && <p>{person?.name||id} · {j.skills.join(', ')}</p>}
        <label>{ta?(vi?'Câu hỏi hoặc lý do và nội dung cần sửa':'Question or required corrections'):
          (vi?'Căn cứ đánh giá theo JD':'Evidence of fit')}<textarea required name="note"/></label>
        <div className="row">
          <button className="primary" value={ta?'clarify':'yes'}>{ta?(vi?'Yêu cầu làm rõ':'Ask for clarification'):(vi?'Xác nhận phù hợp':'Confirm fit')}</button>
          <button value={ta?'returnHM':'no'}>{ta?(vi?'Trả về HM':'Return to HM'):(vi?'Không phù hợp':'Not a fit')}</button>
        </div>
      </form>;
    });
  });
}
