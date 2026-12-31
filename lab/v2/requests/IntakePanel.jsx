import { FilePreview } from './FilePreview.jsx';
import React, { useState, useRef } from 'react';
import { Upload } from 'lucide-react';
import { resumeText } from '../insights.js';
import { Candidates } from './Tables.jsx';
import {hybrid} from '../hybrid.js';
import { choices, settings, normalizeFields } from '../Intake.jsx';
import { matches } from '../workflow.js';
import { talent } from '../decision.js';
import { gap, split } from '../model.js';
import { historyEntry, normalizedRate } from '../evaluation.js';
import { managers, jdLabels, readJD } from './parse.js';
import demo from '../demo-jd.txt?raw';
export { managers };
export function criteria(v) {
  const skills = split(v.skills);
  return {
    id: v.id,
    grade: v.grade,
    matchingVersion: v.matchingVersion,
    requiredPct:Number(v.requiredPct || 100),
    due: v.due,
    endDate: v.endDate,
    skills,
    bonus: split(v.bonus || ''),
    bonusCriteria: Object.fromEntries(
      split(v.bonus || '').map((s) => [
        s,
        { level: +v.levels?.[s] || 1, years: +v.experience?.[s] || 0 },
      ]),
    ),
    minimum: Object.fromEntries(skills.map((s) => [s, +v.levels?.[s] || 1])),
    ...Object.fromEntries(skills.map((s, i) => ['years' + i, +v.experience?.[s] || 0])),
  };
}
export function submitHM(db, j, v, t) {
  const data = criteria(v);
  if (
    !data.skills.length ||
    !v.title.trim() ||
    !v.client.trim() ||
    (!v.purpose.trim() && v.client === 'N/A')
  )
    throw Error(
      t(
        'Kiểm tra vị trí, dự án, kỹ năng và lý do.',
        'Check position, project, skills and justification.',
      ),
    );
  if (v.endDate && v.endDate < v.due) throw Error('End date precedes start date.');
  const vacancies=v.kind==='backfill'?(v.vacancy||'').split(',').map(k=>k.trim()).filter(Boolean):[];
  const normalized=vacancies.map(k=>k.toLowerCase());
  if(v.kind==='backfill' && (vacancies.length!==Number(v.backfillCount||1) || vacancies.length>+v.qty || new Set(normalized).size!==vacancies.length || db.jobs.some(other=>other.id!==j.id && !['Declined','Cancelled'].includes(other.gate) && gap(other)>0 && (other.vacancy||'').split(',').some(k=>normalized.includes(k.trim().toLowerCase()))))) throw Error('Position already requested.');
  const seatPlan=Array.from({length:+v.qty},(_,i)=>({id:j.id+'-'+(i+1),kind:vacancies[i]?'backfill':'new',vacancy:vacancies[i]||null}));
  const staff = matches(db, data),
    pool = talent(db, data);
  const selected = v.hmInternal.filter((id) => staff.some((p) => p.id === id)),
    ids = v.hmTalent.filter((id) => pool.some((p) => p.id === id));
  if (!(data.requiredPct > 0 && data.requiredPct<=100) || (+v.qty>1 && !['Flexible','Minimum','All'].includes(v.staffing)) || (v.staffing==='Minimum' && !(Number.isInteger(+v.minPeople) && +v.minPeople>0 && +v.minPeople<=+v.qty))) throw Error(t('Kiểm tra tỷ lệ và số người tối thiểu','Check effort and minimum headcount.'));
  const open = +v.qty - selected.length - ids.length;
  if (open < 0) throw Error('Outside funded headcount.');
  const external = open > 0 && !!v.external;
  if (external && staff.length > selected.length && !v.hmReason?.trim())
    throw Error('Reason required');
  const rate = normalizedRate({ ...v, monthly: v.inputRate });
  const update = {
    ...v,
    ...data,
    hmConfirmed: true,
    hmInternal: selected,
    hmTalent: ids,
    external,
    selected,
    talentIds: ids,
    checked: [],
    qty: +v.qty, minPeople:+v.qty===1?1:v.staffing==='All'?+v.qty:v.staffing==='Minimum'?+v.minPeople:1,
    project: v.client === 'N/A' ? '' : v.client,
    criteria: data.skills,
    hmRate: rate,
    monthly: rate,
    gate: 'TA Manager',
    reason: null,
    delegate: null,
    reviewed: false,
    vacancy: v.kind === 'backfill' ? v.vacancy.trim() : '',
    seatPlan,
    demandType:v.demandType,
    commercialStatus: 'Unconfirmed',
    contractProposal: {by:j.requesterId || 'hiring_manager', proposedAt:Date.now(), value:['Internal','Strategic'].includes(v.demandType)?'Not applicable':v.commercialStatus || (v.demandType==='Confirmed'?'Signed':'Negotiating')},
    chance: v.demandType === 'Confirmed' ? 100 : 75,
  };
  update.history = [...(j.history || []), historyEntry(j, update, j.gate, j.gate)];
  Object.assign(j, update);
}
export function Attachment({ file, t }) {
  return file ? <FilePreview file={file} t={t} /> : null;
}
export function UploadJD({ db={}, v, patch, t, l, busy, wait }) {
  const ref = useRef(null),
    [error, warn] = useState(''),
    [dragging, drag] = useState(false),
    pending = v.pending,
    undo = Object.fromEntries(Object.entries(pending?.auto || {})
      .filter(([key,value])=>v[key]===value).map(([key])=>[key,'']));
  async function read(file) {
    if (!file || busy) return;
    wait(true);
    warn('');

    try {
      if (file.size > 1048576) throw Error('Maximum file size is 1 MB.');
      if (!/\.(txt|pdf|docx)$/i.test(file.name))
        throw Error('Parsing unavailable. Enter details manually or use TXT.');
      // Use a local buffer even for files supplied from another window.
      const bytes = Uint8Array.from(new Uint8Array(await file.arrayBuffer())).buffer;
      const text = await resumeText({
        name: file.name,
        text: () => file.text(),
        arrayBuffer: () => bytes.slice(0),
      },'jd');
      if (!text.trim()) throw Error('Parsing unavailable. Enter details manually or use TXT.');
      const data = new Uint8Array(bytes);
      let raw = '';
      for (let n = 0; n < data.length; n += 8192)
        raw += String.fromCharCode(...data.subarray(n, n + 8192));
      const attachment = { name: file.name, text, bytes: btoa(raw) };
      const {values,...meta}=await hybrid('jd',text,readJD(text));
      const parsed=normalizeFields(db,values);
      attachment.parsed=parsed;
      attachment.parsing=meta;
      if (pending || v.attachment || Object.keys(parsed).some((k) => String(v[k] ?? '').trim())) {
        const auto = Object.fromEntries(Object.entries(parsed).filter(([key,value]) =>
          Object.hasOwn(jdLabels,key) && value && !String(undo[key] ?? v[key] ?? '').trim()));
        patch({pending:{...attachment,auto},...undo,...auto});
      }
      else apply(false, attachment, parsed);
    } catch (e) {
      warn(
        l.tr(
          e.message === 'Maximum file size is 1 MB.'
            ? e.message
            : 'Parsing unavailable. Enter details manually or use TXT.',
        ),
      );
    } finally {
      wait(false);
    }
  }
  const fields = pending ? pending.parsed || readJD(pending.text) : {};
  function apply(replace, attachment = pending, parsed = fields) {
    const {auto,...file} = attachment;
    const next = { attachment:file };
    for (const [k, val] of Object.entries(parsed))
      if (val.trim() && (replace || !String(v[k] ?? '').trim())) next[k] = val;
    if (next.client && (replace || !v.am)) next.am = managers[next.client] || '';
    patch({ ...next, pending: null });
  }
  return (
    <div
      className="drop jdUpload" data-dragging={dragging}
      onDragOver={e=>{e.preventDefault();drag(true);}}
      onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget)) drag(false);}}
      onDrop={(e) => {
        e.preventDefault();
        drag(false);
        read(e.dataTransfer.files[0]);
      }}
    >
      <div className="tools">
        <button type="button" disabled={busy} onClick={() => ref.current.click()}>
          <Upload size={16} />
          {busy
            ? t('Đang đọc…', 'Reading…')
            : (pending || v.attachment)
              ? t('Thay JD', 'Replace JD')
              : t('Tải JD', 'Upload JD')}
        </button>
        <input
          aria-label={t('Tải JD', 'Import JD')}
          hidden
          ref={ref}
          type="file"
          accept=".pdf,.txt,.docx"
          onChange={(e) => {
            read(e.target.files[0]);
            e.target.value = '';
          }}
        />
        <span>{t('hoặc kéo thả JD vào đây', 'or drop a JD here')} PDF, DOCX, TXT ≤ 1 MB</span>
        <a
          href={'data:text/plain;charset=utf-8,' + encodeURIComponent(demo)}
          download="demo-jd.txt"
        >
          {t('Tải mẫu', 'Sample JD')}
        </a>
      </div>
      {error && <p role="alert">{error}</p>}
      {pending ? (
        <>
          <div className="jdChanges">
          <Attachment file={pending} t={t} />
          <details className="jdDetected">
            <summary>{t(`Xem ${Object.keys(fields).length} trường sẽ cập nhật`, `Review ${Object.keys(fields).length} detected fields`)}</summary>
            {Object.keys(fields)
              .map((k) =>
                l.tr(
                  jdLabels[k] ||
                    {
                      title: 'Position title',
                      skills: 'Skills',
                      grade: 'Seniority',
                      client: 'Project',
                      contract: 'Contract type',
                    }[k],
                ),
              )
              .join(', ')}
          </details>
          </div>
          <div className="tools">
            <button type="button" className="primary" onClick={() => apply(true)}>
              {t('Áp dụng JD', 'Apply JD')}
            </button>
            <button type="button" onClick={() => apply(false)}>
              {t('Chỉ điền ô trống', 'Fill blanks only')}
            </button>
            <button type="button" onClick={() => patch({pending:null,...undo})}>
              {t('Hủy', 'Cancel')}
            </button>
          </div>
        </>
      ) : (
        v.attachment && (
          <>
            <Attachment t={t} file={v.attachment} />
            <button type="button" onClick={() => patch({ attachment: null })}>
              {t('Gỡ tệp, giữ nội dung', 'Remove file, keep fields')}
            </button>
          </>
        )
      )}
    </div>
  );
}
export function IntakePanel(props) {
  const { v, field, patch, t, l, db, check } = props;
  const data = criteria(v),
    staff = data.skills.length ? matches(db, data) : [],
    pool = data.skills.length ? (props.app ? props.app.talentMatches(data) : talent(db, data)) : [];
  const internal = v.hmInternal.filter((id) => staff.some((p) => p.id === id)),
    ids = v.hmTalent.filter((id) => pool.some((p) => p.id === id));
  const open = +v.qty - internal.length - ids.length;
  const optional = { required: false };
  const projects = [
    ...new Set(
      [
        v.client,
        ...choices(db, 'Project'),
        ...db.jobs.flatMap((x) => [x.client, x.project]).filter(x=>!settings(db,'Project',x).disabled),
        'N/A',
      ].filter(Boolean),
    ),
  ];
  return (
    <>
      <UploadJD {...props} />
      <section>
        <h2>{t('Nhu cầu tuyển dụng', 'Hiring needs')}</h2>
        <div className="pair">
          {field('client', t('Dự án', 'Project'), projects, {
            onChange: (e) => patch({ client: e.target.value, am: managers[e.target.value] || '' }),
          })}
          {field('title', t('Vị trí', 'Position'))}
          {field('grade', t('Cấp bậc', 'Level'), 'text', optional)}
          {field('qty', t('Số người', 'Headcount'), 'number', {
            min: 1,
            readOnly: v.kind === 'backfill',
          })}
          <div className="effortField">
                {field('requiredPct',t('Effort mỗi người (%)','Effort per person (%)'),'number',{min:1,max:100,value:v.requiredPct??100})}
                <output aria-label={t('Tổng FTE','Total FTE')}>
                  {+v.qty > 0 && +(v.requiredPct ?? 100) > 0 && +(v.requiredPct ?? 100) <= 100
                    ? +(+v.qty * +(v.requiredPct ?? 100) / 100).toFixed(2) + ' FTE' : '—'}
                </output>
              </div>
          {+v.qty>1 && field('staffing',t('Điều kiện triển khai','Staffing requirement'),['','Flexible','Minimum','All'])}
          {+v.qty>1 && v.staffing==='Minimum' && field('minPeople',t('Tối thiểu','Minimum people'),'number',{min:1,max:v.qty})}
          {field('due', t('Cần trước ngày', 'Start date'), 'date', { min: props.today })}
          {field(
            'city',
            t('Địa điểm', 'Location'),
            props.app ? [...new Set([...choices(db,'Work location'),v.city].filter(Boolean))] : 'text',
          )}
          {field('priority', t('Ưu tiên', 'Priority'), [...new Set([...choices(db,'Priority'),v.priority].filter(Boolean))])}
          {v.kind !== 'backfill' &&
            field('demandType', t('Loại nhu cầu', 'Demand type'), [
              'Pipeline',
              'Confirmed',
              'Strategic',
              'Internal',
            ])}
        </div>
        {check('backfill', t('Tuyển thay thế', 'Backfill'), {
          checked: v.kind === 'backfill',
          onChange: (e) =>
            patch({
              kind: e.target.checked ? 'backfill' : 'new',
              qty: e.target.checked ? 1 : v.qty,
              demandType: v.demandType === 'Backfill' ? 'Confirmed' : v.demandType,
            }),
        })}
        {v.kind === 'backfill' && field('vacancy', t('Mã vị trí trống', 'Vacant position ID'))}
        {field('purpose', t('Vì sao cần tuyển?', 'Why we are hiring'), 'area', {
          required: v.client === 'N/A',
        })}
      </section>
      <section>
        <h2>{t('Mô tả công việc', 'Job description')}</h2>
        {field(
          'skills',
          t('Kỹ năng bắt buộc, phân cách bằng dấu phẩy', 'Required skills, comma separated'),
        )}
        {field('bonus', t('Kỹ năng ưu tiên', 'Preferred skills'), 'text', optional)}
        <details>
          <summary>
            {t('Mức kỹ năng và kinh nghiệm', 'Levels and experience')} / {data.skills.length}
          </summary>
          {data.skills.map((s, index) => (
            <div className="pair" key={s}>
              {[
                ['levels', t('mức', 'level'), 1, 5],
                ['experience', t('năm', 'years'), 0, 60],
              ].map(([k, label, min, max]) => (
                <label key={k}>
                  {s} / {label}
                  <input
                    type="number"
                    name={(k === 'levels' ? 'level' : 'years') + index}
                    min={min}
                    max={max}
                    value={v[k]?.[s] ?? (props.app ? '' : min)}
                    onChange={(e) => patch({ [k]: { ...v[k], [s]: e.target.value } })}
                  />
                </label>
              ))}
            </div>
          ))}
        </details>
        {field('description', t('Mô tả', 'Description'), 'area', optional)}
        <details>
          <summary>
            {t('Trách nhiệm, yêu cầu và phúc lợi', 'Responsibilities, requirements and benefits')}
          </summary>
          {Object.entries(jdLabels)
            .slice(1)
            .map(([k, label]) => (
              <React.Fragment key={k}>{field(k, l.tr(label), 'area', optional)}</React.Fragment>
            ))}
        </details>
      </section>
      {!props.app || props.app.hm || props.app.access.field('rate') === 2 ? (
        <details>
          <summary>
            {t('Hợp đồng và giá bán', 'Contract and pricing')} / {v.am} / {v.inputRate || '—'}{' '}
            {v.currency}/{l.tr(v.unit)}
          </summary>
          <div className="pair">
            {field('am', 'Account Manager', 'text', optional)}
            {field('contract', t('Loại hợp đồng', 'Contract type'), 'text', optional)}
            {field('contractRef', t('Mã hợp đồng', 'Contract reference'), 'text', optional)}
            {field('endDate', t('Ngày kết thúc', 'Allocation end'), 'date', {
              min: v.due,
              ...optional,
            })}
            {field('months', t('Số tháng tính phí', 'Billable months'), 'number', {
              min: 1,
              ...optional,
            })}
            {field('inputRate', t('Giá bán cho khách', 'Rate'), 'number', {
              step: 'any',
              min: 0.01,
              ...optional,
            })}
            {field('currency', t('Tiền tệ', 'Currency'), ['USD', 'VND'])}
            {field('unit', t('Đơn vị', 'Unit'), ['Month', 'Day'])}
            {v.currency === 'VND' &&
              field('fx', 'VND / USD', 'number', { min: 1, required: !!v.inputRate })}

          </div>
          {field('backup', t('Phương án dự phòng', 'Fallback plan'), 'area', optional)}
        </details>
      ) : (
        <details>
          <summary>{t('Thông tin dự án', 'Project details')}</summary>
          <div className="pair">
            {field('am', 'Account Manager', 'text', optional)}
            {field('contract', t('Loại hợp đồng', 'Contract type'), 'text', optional)}
            {field('contractRef', t('Mã hợp đồng', 'Contract reference'), 'text', optional)}
            {field('endDate', t('Ngày kết thúc', 'Allocation end'), 'date', {
              min: v.due,
              ...optional,
            })}
            {field('months', t('Số tháng tính phí', 'Billable months'), 'number', {
              min: 1,
              ...optional,
            })}
          </div>
          {field('backup', t('Phương án dự phòng', 'Fallback plan'), 'area', optional)}
        </details>
      )}
      <section className="widePanel">
        <Candidates
          mode="hm"
          v={{ selected: internal, talentIds: ids }}
          j={{ ...v, ...data }}
          {...{ patch, t, l, staff, pool }}
        />
        <div className="tools">
          <b>
            {internal.length + ids.length} / {v.qty} {t('đã chọn', 'selected')}
          </b>
          {open > 0 && check('external', t('Đề nghị tuyển ngoài', 'Request external recruitment'))}
        </div>
        {field('hmReason', t('Lý do đề xuất nguồn', 'Reason for this sourcing'), 'area', {
          disabled: !v.external || open <= 0,
          required: !!v.external && open > 0 && staff.length > internal.length,
        })}
      </section>
    </>
  );
}
