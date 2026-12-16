
// D12: seven hiring personas. The label is for orientation only — every screen gates on
// permissions, and the server scopes rows and masks salary on its own.
export type Persona =
  | 'ceo'
  | 'cpo'
  | 'ta_manager'
  | 'recruiter'
  | 'hiring_manager'
  | 'super_admin'
  | 'member';

export const PERSONA_LABEL: Record<Persona, string> = {
  ceo: 'CEO',
  cpo: 'CPO',
  ta_manager: 'TA Manager',
  recruiter: 'Recruiter',
  hiring_manager: 'Hiring Manager',
  super_admin: 'Super Admin',
  member: 'Member',
};

export function personaOf(
  s: {role_summary:{roles:string[]},permissions:string[]},
): Persona {
  const roles = new Set(s.role_summary.roles);
  if (roles.has('hiring.ceo')) return 'ceo';
  if (roles.has('hiring.hrm')) return 'cpo';
  if (roles.has('hiring.manager')) return 'ta_manager';
  if (roles.has('hiring.recruiter')) return 'recruiter';
  if (roles.has('org.admin') || roles.has('tenant.admin')) return 'super_admin';
  if (s.permissions.includes('hiring.requisition.read')) return 'hiring_manager';
  return 'member';
}
