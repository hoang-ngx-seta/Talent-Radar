const all = ['overview','approvals','demand','bench','allocation','skills','mobility',
  'positions','candidates','interviews','offers','onboarding','talent','settings'];
export const roles = ['member','recruiter','sample-mai','hiring_manager','ta_manager','cpo','ceo','super_admin'];
export function pages(role) {
  return all.filter(k => {
    if (role === 'member') return ['overview','allocation','skills','mobility','candidates','interviews'].includes(k);
    if (k === 'settings') return role === 'super_admin';
    if (k === 'approvals') return !['recruiter','sample-mai','hiring_manager'].includes(role);
    return role !== 'hiring_manager' || !['offers','onboarding','talent'].includes(k);
  });
}
export const extras = {
  overview:['modal=search','modal=notifications','section=bi','section=capacity','section=hiring','section=mine'],
  positions:['layout=board','modal=job&id=j0','q=zzzz'],
  candidates:['layout=board','modal=add','modal=candidate&id=c0','modal=candidate&id=c1','modal=candidate&id=c2','filter=consent','stage=Rejected','q=zzzz'],
  interviews:['view=calendar','view=calendar&span=month','view=calendar&span=day','view=calendar&span=work','modal=schedule','modal=interview&id=c0&appointment=c0'],
  skills:['modal=worker&id=p0','q=zzzz'], bench:['q=zzzz'],allocation:['modal=assign&id=p0'],
  demand:['modal=create'], settings:['modal=reset']
};
export function permitted(role, query) {
  if(query==='section=mine') return role==='ta_manager';
  if(query==='section=capacity') return !['member','sample-mai','recruiter'].includes(role);
  if(query==='section=hiring') return role!=='member';
  if(query==='modal=create') return !['ceo','member'].includes(role);
  if(query.startsWith('modal=assign')) return ['ta_manager','super_admin','cpo'].includes(role);
  if(['modal=add','modal=schedule'].includes(query)) return ['ta_manager','recruiter','sample-mai','super_admin'].includes(role);
  return true;
}

// Sample records outside the assigned account's scope are intentional access checks.
export function denied(role, query) {
  const restricted = {
    member: ['modal=candidate&id=c1', 'modal=candidate&id=c2'],
    hiring_manager: ['modal=candidate&id=c1', 'modal=candidate&id=c2'],
    recruiter: ['modal=candidate&id=c1'],
    'sample-mai': ['modal=candidate&id=c0', 'modal=candidate&id=c2',
      'modal=interview&id=c0&appointment=c0', 'modal=job&id=j0'],
    super_admin: ['modal=add'],
  };
  return restricted[role]?.includes(query) ?? false;
}
