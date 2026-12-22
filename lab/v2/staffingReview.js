// 06.1–06.4. A clarification does not move the job or stop the clock.
export function assignedRecruiter(a,j) {
  const name=a.user?.name || (a.identity==='recruiter'?'Linh Pham':null);
  return !!(name && a.includesJob(j) && a.forJob(j).has('recruiter') &&
    a.forJob(j).can('manage') && (j.owner===name || j.support?.includes(name)));
}
export function pendingQuestions(j){
  const answered=new Set((j.history||[]).filter(h=>h.kind==='answer').map(h=>h.question));
  return (j.history||[]).filter(h=>h.kind==='clarify' && !answered.has(h.time));
}
export function answer(j,a,question,reason,at=Date.now()){
  if(j.gate!=='TA Manager'||!a.includesJob(j)||!a.forJob(j).can('endorse')||
    a.identity!==j.requesterId||!reason?.trim()||!pendingQuestions(j).some(h=>h.time===question))
    throw Error('Access denied.');
  j.history.push({kind:'answer',question,reason:reason.trim(),actor:a.identity,
    role:'Hiring Manager',gate:j.gate,time:at});
}
export function feedback(j,a,kind,reason,at=Date.now()){
  if(j.gate!=='TA Manager'||!j.requesterId||!assignedRecruiter(a,j)||
     !['clarify','returnHM'].includes(kind) || (kind==='returnHM'&&j.dispute?.trim()))
    throw Error('Access denied.');
  if(!reason?.trim())throw Error('Reason required');
  if(kind==='returnHM'){
    j.gate='Hiring Manager';
    j.reason=reason.trim();
    delete j.taAccepted;
    delete j.taDraft;
  }
  (j.history??=[]).push({role:'Recruiter',actor:a.identity,kind,reason:reason.trim(),gate:j.gate,time:at});
}
export function responseTimes(j,now=Date.now()){
  const rows=(j.history||[]).filter(h=>Number.isFinite(h.time));
  const waits={};
  rows.forEach((r,i)=>{
    const end=rows[i+1]?.time??now;
    waits[r.gate]=(waits[r.gate]||0)+Math.max(0,end-r.time);
  });
  return {total:Math.max(0,now-(rows[0]?.time??now)),waits,
    returns:rows.filter(r=>r.gate==='Hiring Manager'&&['TA Manager','Recruiter'].includes(r.role)).length};
}
// 07.1. Bind each endorsement to a specific shortlist and JD version.
export function endorsed(j,id){
  const x=j.endorsements?.[id];
  return !!x && x.by===j.requesterId && x.round===j.shortlistRound &&
    x.version===(j.cardVersion??1) && x.accept && !!x.reason?.trim();
}
export function endorse(j,a,id,reason,accept,at=Date.now()){
  if(!a.includesJob(j)||!a.forJob(j).can('endorse')||a.identity!==j.requesterId||
    j.gate!=='CPO'||!j.selected?.includes(id)||!reason?.trim()||typeof accept!=='boolean')
    throw Error('Access denied.');
  (j.endorsements??={})[id]={by:a.identity,round:j.shortlistRound,version:j.cardVersion??1,
    reason:reason.trim(),accept,at};
  (j.history??=[]).push({role:'Hiring Manager',actor:a.identity,kind:'fit',id,accept,
    reason:reason.trim(),gate:j.gate,time:at});
}
