
import { usd } from './money.js';
import { Check, ChevronRight, Plus, } from 'lucide-react';
import React, { useState } from 'react';
import {
  areas,
  changeAccess,
  fields,
  needsReason,
  roleList,
  scopes,
  users,
  verbs,
} from './access.js';
import { useLanguage } from './i18n.js';
import { Action, Field } from './Planning.jsx';
import { split } from './model.js';
import { scoreFit } from './candidateFlow.js';

const sections = ['Users', 'Roles', 'Permission matrix', 'Data access', 'Access history'];
const levels = ['Hidden', 'View', 'Edit'];
const unique = (items) => [...new Set(items.filter(Boolean))].sort();
function UserEditor({ db, user, list, save, close }) {
  const { tr } = useLanguage();
  const [scope, set] = useState(user?.scope || 'default');
  const options =
    scope === 'project'
      ? db.jobs.map((j) => j.project || j.client)
      : scope === 'account'
        ? db.jobs.map((j) => j.client)
        : db.jobs.map(
            (j) => db.organization?.[j.client]?.[scope] || j[scope] || j.plans?.vi?.[scope],
          );
  return (
    <Action
      label="Save user"
      run={(v, f) =>
        save({
          kind: 'user',
          id: user?.id || crypto.randomUUID(),
          name: v.name,
          email: v.email,
          person: v.person,
          roles: f.getAll('roles'),
          rateProjects:f.getAll('rateProjects'), roleProjects:Object.fromEntries(f.getAll('roles').map(id=>[id,f.getAll('project-'+id)]).filter(([,values])=>values.length)),
          scope,
          values: f.getAll('values'),
          disabled: !!v.disabled,
        })
      }
    >
      <div className="title">
        <h3>{tr(user ? 'Edit user' : 'Add user')}</h3>
        <button type="button" onClick={close}>
          {tr('Cancel')}
        </button>
      </div>
      <small>{tr('Sample directory only. No accounts or invitations are created.')}</small>
      <div className="workpair">
        <Field label="Full name" name="name" defaultValue={user?.name} />
        <Field label="SSO email" type="email" name="email" defaultValue={user?.email} />
      </div>
      <fieldset>
        <legend>{tr('Roles')}</legend>
        <div className="accessChoices">
          {list.map((r) => (
            <label key={r.id}>
              <input
                type="checkbox"
                name="roles"
                value={r.id}
                defaultChecked={(user?.roles || []).includes(r.id)}
              />
              {tr(r.name)}
            </label>
          ))}
        </div>
      </fieldset>
      <details><summary>{tr('Limit projects per role')}</summary>
        <p>{tr('Leave blank to inherit the account scope.')}</p>
        {list.filter(r=>r.id!=='super_admin').map(r=><label key={r.id}>{tr('Project')} / {tr(r.name)}
          <select multiple name={'project-'+r.id} defaultValue={user?.roleProjects?.[r.id]||[]}>
            {unique(db.jobs.map(j=>j.project||j.client)).map(project=><option key={project}>{project}</option>)}
          </select>
        </label>)}
        <label>HM / {tr('Client rate')}
          <select multiple name="rateProjects" defaultValue={user?.rateProjects||[]}>
            {unique(db.jobs.map(j=>j.project||j.client)).map(project=><option key={project}>{project}</option>)}
          </select>
        </label>
      </details>
      <div className="workpair">
        <label>
          {tr('Data scope')}
          <select value={scope} onChange={(e) => set(e.target.value)}>
            {Object.entries(scopes).map(([k, label]) => (
              <option key={k} value={k}>
                {tr(label)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Employee profile')}
          <select name="person" defaultValue={user?.person || ''} required={scope === 'self'}>
            <option value="">{tr('Not linked')}</option>
            {db.people
              .filter((p) => !p.inactive)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      {['account', 'project', 'unit', 'department'].includes(scope) && (
        <fieldset key={scope}>
          <legend>{tr(scopes[scope])}</legend>
          <div className="accessChoices">
            {unique(options).map((value) => (
              <label key={value}>
                <input
                  type="checkbox"
                  name="values"
                  value={value}
                  defaultChecked={user?.scope === scope && user.values.includes(value)}
                />
                {value}
              </label>
            ))}
          </div>
          {!unique(options).length && (
            <small>
              {tr('Map accounts to business units and departments in Data access first.')}
            </small>
          )}
        </fieldset>
      )}
      {user && (
        <label className="row">
          <input type="checkbox" name="disabled" defaultChecked={user.disabled} />
          {tr('Disable access')}
        </label>
      )}
    </Action>
  );
}
function Matrix({ list, save, financial }) {
  const { tr, lang } = useLanguage();
  const [rows, set] = useState(list),
    [reason, explain] = useState('');
  const sensitive = rows.some((r) =>
    needsReason(
      list.find((old) => old.id === r.id),
      r,
    ),
  );
  const dirty = JSON.stringify(rows) !== JSON.stringify(list);

  const groups = financial
    ? [[null, fields]]
    : [
        ['Workspace', areas],
        ['Actions', verbs],
      ];
  const update = (row, k, v) =>
    set(
      rows.map((r) =>
        r.id !== row.id
          ? r
          : financial
            ? { ...r, fields: { ...r.fields, [k]: +v } }
            : {
                ...r,
                permissions: v ? [...r.permissions, k] : r.permissions.filter((key) => key !== k),
              },
      ),
    );
  return (
    <>
      <div className="accessScroll">
        <table>
          <thead>
            <tr>
              <th>{tr(financial ? 'Field' : 'Permission')}</th>
              {rows.map((r) => (
                <th key={r.id}>{tr(r.name)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map(([group, entries]) => (
              <React.Fragment key={group || 'fields'}>
                {group && (
                  <tr className="accessGroup">
                    <th colSpan={rows.length + 1}>{tr(group)}</th>
                  </tr>
                )}
                {Object.entries(entries).map(([k, raw]) => {
                  const label = k === "verifyProject" && lang === "vi" ? "Xác minh lịch sử dự án" : raw;
                  return (
                  <tr key={k}>
                    <th scope="row">{tr(label)}</th>
                    {rows.map((r) => {
                      const title = [tr(r.name), tr(label)].join(', ');
                      return (
                        <td key={r.id}>
                          {financial ? (
                            <select
                              value={r.fields[k] || 0}
                              aria-label={title}
                              onChange={(e) => update(r, k, e.target.value)}
                            >
                              {levels.slice(0, k === 'margin' ? 2 : 3).map((l, i) => (
                                <option key={l} value={i}>
                                  {tr(l)}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              aria-label={title}
                              type="checkbox"
                              checked={r.permissions.includes(k)}
                              onChange={(e) => update(r, k, e.target.checked)}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );})}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {sensitive && (
        <label>
          {tr('Enter the reason for granting this access.')}
          <input value={reason} onChange={(e) => explain(e.target.value)} />
        </label>
      )}
      <div className="accessSave">
        <button
          type="button"
          disabled={!dirty || (sensitive && !reason.trim())}
          className="primary"
          onClick={() =>
            save({
              id: financial ? 'Data access' : 'Permission matrix',
              kind: 'matrix',
              rows,
              reason: sensitive ? reason : '',
            })
          }
        >
          <Check />
          {tr('Save permissions')}
        </button>
        <button type="button" onClick={() => set(list)}>
          {tr('Discard changes')}
        </button>
      </div>
    </>
  );
}
function Organization({ db, save }) {
  const { tr } = useLanguage();
  const clients = unique(db.jobs.map((j) => j.client));
  return (
    <details>
      <summary>{tr('Account mapping')}</summary>
      <Action
        label="Save mapping"
        run={(v) =>
          save({
            kind: 'org',
            id: 'Account mapping',
            organization: Object.fromEntries(
              clients.map((c, i) => [
                c,
                { unit: v[`u${i}`].trim(), department: v[`d${i}`].trim() },
              ]),
            ),
          })
        }
      >
        {clients.map((client, i) => (
          <div className="accessOrg" key={client}>
            <strong>{client}</strong>
            {['unit', 'department'].map((k) => (
              <Field
                key={k}
                name={k[0] + i}
                label={scopes[k]}
                required={false}
                defaultValue={db.organization?.[client]?.[k] || ''}
              />
            ))}
          </div>
        ))}
      </Action>
    </details>
  );
}
function History({ db }) {
  const { tr, dateTime } = useLanguage();
  const describe = (r) =>
    [
      r.name,
      ...(r.permissions || []).map((k) => tr(areas[k] || verbs[k])),
      ...Object.entries(r.fields || {}).map(([k, n]) => [tr(fields[k]), tr(levels[n])].join(' → ')),
    ].join(', ');
  const detail = (x) =>
    !x
      ? '—'
      : Array.isArray(x)
        ? x.map(describe).join('\n')
        : x.roles
          ? [
              x.name,
              x.email,
              x.roles.map((id) => roleList(db).find((r) => r.id === id)?.name || id).join(', '),
              tr(scopes[x.scope]),
              x.values.join(', '),
              x.person,
              tr(x.disabled ? 'Disabled' : 'Active'),
            ]
              .filter(Boolean)
              .join('\n')
          : x.permissions
            ? describe(x)
            : Object.entries(x)
                .map(([k, v]) => [k, v.unit, v.department].join(', '))
                .join('\n');
  // For role and matrix edits, list only the settings that changed: "Current salary: Hidden → View".
  const rows = (h) => {
    const pairs = (Array.isArray(h.after) ? h.after : [h.after])
      .filter((r) => r?.permissions)
      .map((r) => [(Array.isArray(h.before) ? h.before : [h.before]).find((b) => b?.id === r.id), r]);
    if (!pairs.length || pairs.some(([b]) => !b)) return null;
    return pairs.flatMap(([b, a]) => [
      ...Object.keys(fields)
        .filter((k) => (b.fields?.[k] || 0) !== (a.fields?.[k] || 0))
        .map((k) => [tr(a.name), tr(fields[k]), tr(levels[b.fields?.[k] || 0]), tr(levels[a.fields?.[k] || 0])]),
      ...[...new Set([...b.permissions, ...a.permissions])]
        .filter((k) => b.permissions.includes(k) !== a.permissions.includes(k))
        .map((k) => [
          tr(a.name),
          tr(areas[k] || verbs[k]),
          tr(b.permissions.includes(k) ? 'Allowed' : 'Not allowed'),
          tr(a.permissions.includes(k) ? 'Allowed' : 'Not allowed'),
        ]),
    ]);
  };
  if (!db.accessHistory?.length) return <p>{tr('No changes yet.')}</p>;
  return db.accessHistory.map((h) => (
    <details key={h.id}>
      <summary>
        {tr(h.subject)}{' '}
        <small>
          {h.actor}{' '}
          <time>
            {dateTime(h.at)}
          </time>
        </small>
      </summary>
      {h.reason && <p>{h.reason}</p>}
      {rows(h) ? (
        <table className="decTable logTable">
          <thead>
            <tr>
              {['Role', 'Setting', 'Before', 'After'].map((x) => (
                <th key={x}>{tr(x)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows(h).map((r, i) => (
              <tr key={i}>
                {r.map((x, n) => (
                  <td key={n}>{x}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="workpair">
          {['before', 'after'].map((k) => (
            <div key={k}>
              <strong>{tr(k === 'before' ? 'Before' : 'After')}</strong>
              <p className="accessDiff">{detail(h[k])}</p>
            </div>
          ))}
        </div>
      )}
    </details>
  ));
}
export function Access({ d }) {
  const { tr } = useLanguage(),
    db = d.db,
    list = roleList(db),
    directory = users(db);
  const section = sections[Number(d.route.access)] || 'Users',
    pick = (s) => d.go({ access: sections.indexOf(s) || null }, true),
    [focus, highlight] = useState(null),
    [edit, open] = useState(null),
    [error, fail] = useState('');
  const close = () => {
    open(null);
    fail('');
  };
  const save = (op) => {
    try {
      changeAccess(structuredClone(db), d.access.identity, op);
    } catch (e) {
      fail(e.message);
      return;
    }
    d.write('Access updated', (n) => changeAccess(n, d.access.identity, op), close);
  };
  const isUser = section === 'Users';
  return (
    <section className="accessPanel">
      <div className="tabs">
        {sections.map((s) => (
          <button
            type="button"
            aria-pressed={s === section}
            key={s}
            onClick={() => {
              close();
              highlight(null);
              pick(s);
            }}
          >
            {tr(s)}
          </button>
        ))}
      </div>
      {error && <p role="alert">{tr(error)}</p>}
      {isUser || section === 'Roles' ? (
        edit ? (
          isUser ? (
            <UserEditor
              db={db}
              user={edit.id ? edit : null}
              list={list}
              close={close}
              save={save}
            />
          ) : edit.remove ? (
            <div className="row">
              <strong>
                {tr('Delete role')} {edit.name}?
              </strong>
              <button type="button" onClick={() => save({ kind: 'remove', id: edit.id })}>
                {tr('Confirm deletion')}
              </button>
              <button type="button" onClick={close}>
                {tr('Cancel')}
              </button>
            </div>
          ) : (
            <Action
              label="Save role"
              run={(v) => {
                const template = list.find((r) => r.id === v.template);
                save({
                  kind: 'role',
                  id: edit.id || crypto.randomUUID(),
                  name: v.name,
                  permissions: edit.permissions || template?.permissions || [],
                  fields: edit.fields || template?.fields || {},
                });
              }}
            >
              <Field name="name" label="Role name" defaultValue={edit.name} maxLength={48} />
              {!edit.id && (
                <label>
                  {tr('Copy permissions from')}
                  <select name="template">
                    <option value="">{tr('No permissions')}</option>
                    {list.map((r) => (
                      <option value={r.id} key={r.id}>
                        {tr(r.name)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" onClick={close}>
                {tr('Cancel')}
              </button>
            </Action>
          )
        ) : (
          <>
            <div className="title">
              <strong>
                {tr(section)} ({isUser ? directory.length : list.length})
              </strong>
              {isUser && <button type="button" className="primary" onClick={() => open({})}><Plus />{tr('Add user')}</button>}
            </div>
            {isUser && !directory.length && (
              <p>{tr('No sample users yet.')}</p>
            )}
            {(isUser ? directory : list).map((r) => (
              <div className="accessItem" key={r.id}>
                <span>
                  <strong>{isUser ? r.name : tr(r.name)}</strong>
                  <small>{isUser ? r.email : tr(r.builtin ? 'Default role' : 'Custom role')}</small>
                </span>
                <span>
                  {isUser
                    ? r.roles.map((k) => tr(list.find((x) => x.id === k)?.name)).join(', ')
                    : `${r.permissions.length} ${tr('permissions')}`}
                  <small>
                    {isUser
                      ? tr(r.disabled ? 'Disabled' : scopes[r.scope])
                      : `${directory.filter((u) => u.roles.includes(r.id)).length} ${tr('users')}`}
                  </small>
                </span>
                <span className="row">
                  {!r.builtin && (
                    <button type="button" onClick={() => open(r)}>
                      {tr('Edit')}
                    </button>
                  )}
                  {!isUser && !r.builtin && (
                    <button type="button" onClick={() => open({ ...r, remove: true })}>
                      {tr('Delete')}
                    </button>
                  )}
                  {isUser ? (
                    !r.disabled && (
                      <button type="button" onClick={() => d.changeRole(r.id)}>
                        {tr('Test access')} <ChevronRight />
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        highlight(r.id);
                        pick('Permission matrix');
                      }}
                    >
                      {tr('Permissions')}
                    </button>
                  )}
                </span>
              </div>
            ))}
          </>
        )
      ) : section === 'Access history' ? (
        <History db={db} />
      ) : (
        <>
          <Matrix
            key={section + db.revision}
            list={
              focus
                ? [...list].sort((a, b) => Number(b.id === focus) - Number(a.id === focus))
                : list
            }
            save={save}
            financial={section === 'Data access'}
          />
          {section === 'Data access' && <Organization db={db} save={save} />}
        </>
      )}
    </section>
  );
}
export function PrivateFields({ d, candidate, person }) {
  const { tr } = useLanguage();
  const a = d.access,
    record = person || candidate;
  const editable = person
    ? a.field('salary') === 2
    : a.can('manage') && a.can('candidates') && !candidate.erased;
  if (!editable && (!person || !a.field('salary'))) return null;
  return (
    <>
      {person && a.field('salary') > 0 && (
        <dl className="jobFacts factGrid candidateFacts">
          <div>
            <dt>{tr('Current salary')}</dt>
            <dd>{record.currentSalary ? usd(record.currentSalary) : tr('Not entered')}</dd>
          </div>
          {record.monthlyCost > 0 && (
            <div>
              <dt>{tr('Monthly cost')}</dt>
              <dd>{usd(record.monthlyCost)}</dd>
            </div>
          )}
        </dl>
      )}
      {editable && (
        <details className={person ? undefined : 'profileEdit'}>
          <summary>{tr(person ? 'Edit current salary' : 'Edit profile')}</summary>
          <Action
            label="Save details"
            run={(v) =>
              d.write('Details saved', (db) => {
                const target = db[person ? 'people' : 'candidates'].find((x) => x.id === record.id);
                if (
                  !person &&
                  a.field('contact') === 2 &&
                  !v.email &&
                  !v.phone?.trim() &&
                  (record.email || record.phone)
                )
                  throw Error('Enter email or phone.');
                if (person) return Object.assign(target, v);
                // Only what changed is written, so each change meets its own permission.
                const next = { ...v, name: v.name.trim(), skills: split(v.skills || '') };
                const shared=['name','email','phone','skills','seniority','languages','years'];
                for(const row of db.candidates) {
                  if(row!==target && (!target.person || row.person!==target.person || row.erased ||
                    !d.candidates.some(x=>x.id===row.id))) continue;
                  let changed=false;
                  for(const [k,value] of Object.entries(next)) {
                    if(row!==target && !shared.includes(k)) continue;
                    if(JSON.stringify(value)===JSON.stringify(row[k]??(k==='skills'?[]:''))) continue;
                    row[k]=structuredClone(value);
                    changed=true;
                  }
                  if(!changed) continue;
                  const j=db.jobs.find(x=>x.id===row.job);
                  if(j) row.fit=scoreFit(row,j);
                  row.events.unshift('Profile updated');
                }
              })
            }
          >
            {person ? (
              <Field
                label="Current salary"
                name="currentSalary"
                type="number"
                min={1}
                defaultValue={record.currentSalary}
              />
            ) : (
              <>
                <Field label="Candidate name" name="name" defaultValue={record.name} />
                {a.field('contact') === 2 && (
                  <div className="workpair">
                    <Field
                      label="Email"
                      name="email"
                      type="email"
                      defaultValue={record.email}
                      required={false}
                    />
                    <Field
                      label="Phone"
                      name="phone"
                      defaultValue={record.phone}
                      required={false}
                    />
                  </div>
                )}
                <Field
                  label="Skills"
                  name="skills"
                  defaultValue={(record.skills || []).join(', ')}
                  required={false}
                />
                <div className="workpair">
                  <Field
                    label="Seniority"
                    name="seniority"
                    defaultValue={record.seniority}
                    required={false}
                  />
                  <Field
                    label="Years of experience"
                    name="years"
                    type="number"
                    min="0"
                    defaultValue={record.years}
                    required={false}
                  />
                </div>
                <div className="workpair">
                  <Field
                    label="Languages"
                    name="languages"
                    defaultValue={record.languages}
                    required={false}
                  />
                  <Field
                    label="Available from"
                    name="available"
                    type="date"
                    defaultValue={record.available}
                    required={false}
                  />
                </div>
                {a.field('expected') === 2 && (
                  <Field
                    label="Expected salary"
                    name="expected"
                    defaultValue={record.expected}
                    required={false}
                  />
                )}
                {a.can('ta') && !record.job && (
                  <Field
                    label="Assigned recruiter"
                    name="owner"
                    defaultValue={record.owner}
                    required={false}
                  />
                )}
                <Field
                  label="Additional notes"
                  name="extraNote"
                  defaultValue={record.extraNote}
                  required={false}
                />
              </>
            )}
          </Action>
        </details>
      )}
    </>
  );
}
