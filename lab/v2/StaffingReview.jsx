import React from 'react';
import {useLanguage} from './i18n.js';
import {feedback,assignedRecruiter,endorse,endorsed,pendingQuestions,answer,responseTimes} from './staffingReview.js';

export function StaffingReview({d}){
  const vi=useLanguage().lang==='vi';
  return d.access.data.jobs.flatMap(j=>{
    const ta=j.gate==='TA Manager' && j.requesterId && assignedRecruiter(d.access,j);
    const hm=j.gate==='CPO' && d.access.identity===j.requesterId && d.access.forJob(j).can('endorse');
    const asks=pendingQuestions(j);
    if(j.gate==='TA Manager' && d.access.identity===j.requesterId && d.access.forJob(j).can('endorse'))
      return asks.map(q=><form className="panel" key={j.id+'-question-'+q.time} onSubmit={e=>{
        e.preventDefault();
        const note=e.currentTarget.elements.note.value;
        d.write(j.title,db=>answer(db.jobs.find(x=>x.id===j.id),d.access,q.time,note));
      }}>
        <h3>{j.title} · {j.client}</h3>
        <label>{q.reason}<textarea required name="note"/></label>
        <button className="primary">{vi?'Trả lời TA':'Reply to TA'}</button>
      </form>);
    const times=responseTimes(j);
    return (ta?[null]:hm?(j.selected||[]).filter(id=>!endorsed(j,id)):[]).map(id=>{
      const person=d.access.data.people.find(p=>p.id===id);
      const questions = ta ? (j.history || []).filter(h => h.kind === 'clarify') : [];
      return <form className="panel staffingDecision" key={j.id+'-'+id} onSubmit={e=>{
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
        {ta && <p>{vi?'Số lần trả về':'Returns'} · {times.returns}</p>}
        {questions.length > 0 && <details open={asks.length > 0}>
          <summary>{vi ? 'Trao đổi với HM' : 'HM discussion'} ({questions.length})</summary>
          {questions.map(q => {
            const reply = j.history.find(h => h.kind === 'answer' && h.question === q.time);
            return <p key={q.time}>TA · {q.reason}<br/>HM · {reply?.reason || (vi ? 'Chờ trả lời' : 'Awaiting reply')}</p>;
          })}
        </details>}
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
