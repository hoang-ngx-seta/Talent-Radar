import { optionName, proposedKind, sourcingOptions } from '../sourcingOptions.js';
import {endorsed} from '../staffingReview.js';
import React from 'react';
import { JobSummary } from '../JobSummary.jsx';
import { limits, lines } from '../approvalFinance.js';
import { hasFinancialPolicy, policyFor } from '../poPolicy.js';
import { shortlist, reasons, requestApproval, scenario } from '../decision.js';
import { Candidates } from './Tables.jsx';
import { percent, usd } from './DecisionParts.jsx';
import './finance-review.css';

function ProjectTotals({db,draft,t}) {
  if (!['Internal','Strategic'].includes(draft.demandType) && draft.pricingModel!=='Fixed Price') return null;
  const x=requestApproval(db,draft);
  if (!x.total) return <p role="status">{t('Kiểm tra kế hoạch, số người, kỳ chi phí và ngân sách','Check plan, headcount, cost period and budget')}</p>;
  return <details className="projectTotals">
    <summary>{x.count} {t('người','people')} · {x.gm==null?'GM / DM —':'GM '+x.gm.toFixed(2)+'% · DM '+x.dm.toFixed(2)+'%'}</summary>
    <table className="decTable"><thead><tr>
    {[t('Kế hoạch','Plan'),t('Cam kết','Committed'),t('Thực chi','Actual'),t('Dự báo','Forecast')].map(name=><th key={name}>{name}</th>)}
    </tr></thead><tbody><tr>{['baseline','committed','actual','total'].map(k=><td key={k}>{usd(x[k])}</td>)}</tr></tbody></table>
  </details>;
}
export function FinanceReview({ common, section, select, children }) {
  const body = React.useRef(null);
  React.useLayoutEffect(() => {
    body.current.scrollTop = 0;
  }, [section]);
  const { t, j, l, v, db, cpo, app, f, draft, needsCEO, field, patch, check, unpriced, staff, pool } =
    common;
  // The CEO reads both proposals on the decision tab, so only the CPO has a people tab.
  const tabs = [
    ['finance', t('Quyết định', 'Decision')],
    cpo && ['sources', t('Nhân sự', 'People')],
    ['summary', t('Yêu cầu', 'Request')],
    ['history', t('Lịch sử', 'History')],
  ].filter(Boolean);
  return (
    <>
      <div className="finHeader">
        <h2>{j.title}</h2>
        {app.discardEdit && (
          <button type="button" onClick={app.discardEdit}>
            {t('Bỏ thay đổi', 'Discard edits')}
          </button>
        )}
      </div>
      <div
        className="reviewShortcuts finTabs"
        role="tablist"
        aria-label={t('Phê duyệt', 'Approval')}
        onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          e.preventDefault();
          const pos = tabs.findIndex(([id]) => id === section);
          const n =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (pos + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          select(tabs[n][0]);
          e.currentTarget.children[n].focus();
        }}
      >
        {tabs.map(([id, name]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={id === section}
            tabIndex={id === section ? 0 : -1}
            onClick={() => select(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <article
        ref={body}
        role="tabpanel"
        aria-label={tabs.find(([id]) => id === section)?.[1]}
        className="finBody"
      >
        <div className="decisionContext" hidden={section !== 'finance'}>
          {j.selected?.some(id=>!endorsed(j,id)) && <p role="alert">{t('Cần HM nhận xác nhận từng người trước khi duyệt', 'Receiving HM confirmation required for each person')}</p>}
          <ProjectTotals {...{db,draft,t}}/>
          {j.dispute && <p>HM / {j.dispute}</p>}
          {j.marketReference && <small>{j.marketReference.source} / P50 {j.marketReference.median} USD / {j.marketReference.survey}</small>}
          {j.investmentBudget>0 && <small>{j.costCenter} / {j.investmentOwner} / {j.investmentBudget} USD / {j.reviewDate}</small>}
          {children}
        </div>
        {section === 'finance' ? (
          <DecisionTab
            {...{ t, j, l, v, db, cpo, app, f, draft, needsCEO, field, patch, check, unpriced, staff }}
          />
        ) : section === 'sources' ? (
          <>
            <Proposal {...{ t, l, j, f }} />
            <Candidates
              {...shortlist(db, j, staff, pool)}
              v={{ selected: j.selected || [], talentIds: j.talentIds || [] }}
              mode="cpo"
              {...{ t, l, j, app }}
            />
          </>
        ) : (
          <JobSummary section={section} review j={j} d={app} funded={cpo ? f.count : j.funded} />
        )}
      </article>
    </>
  );
}

function DecisionTab({ t, j, l, v, db, cpo, app, f, draft, needsCEO, field, patch, check, unpriced, staff }) {
  const x = limits(db, draft, f);
  const decision = requestApproval(db, draft);
  const policy = policyFor(db, draft);
  const targetDM = policy.targetDM;
  const investment = decision.total != null && decision.gm == null;
  const breakdown = React.useRef(null);
  React.useLayoutEffect(() => {
    // Keep the editor open when the first keystroke resolves a missing value.
    if (breakdown.current && decision.route === 'blocked') breakdown.current.open = true;
  }, [decision.route, j.id, v.option]);
  const [each, setEach] = React.useState(false);
  const num = (n) => n.toLocaleString(l.locale, { maximumFractionDigits: 2 });
  const pc = (n) =>
    n == null ? '—' : n.toLocaleString(l.locale, { maximumFractionDigits: 1 }) + '%';
  const count = Math.min(j.qty, Math.max(0, Math.floor(f.count) || 0));
  const people = lines(j, count);
  const overhead = Number(draft.overhead ?? db.rules?.overhead ?? 20);
  const gm = decision.gm;
  const below = gm != null && gm + 1e-9 < x.targetGM;
  const rows = draft.costRows || [];
  const costOf = (i, type) => rows[i]?.cost || (type === 'internal' ? j.internalCost || j.cost : j.cost);
  // Use the tighter of GM and DM for the suggested salary adjustment in the ledger.
  const revenue = decision.revenue ?? x.revenue ?? f.revenue;
  const months = x.revenue ? x.costDuration : 1;
  const outsideRows = rows.slice(f.internal, count);
  const commonPay = outsideRows.length === f.outside && outsideRows.every(r => r.high === outsideRows[0].high);
  const room = Math.min(gm - policy.targetGM, decision.dm - targetDM);
  const ceiling = commonPay && f.outside && !investment && decision.route !== 'blocked' &&
    revenue > 0 && months > 0 && Number.isFinite(room) && !j.sources
    ? Math.max(0, Math.floor((outsideRows[0].cost + revenue * room / 100 / months / f.outside)
        / (1 + overhead / 100) + 1e-9))
    : null;
  const limit = draft.budget;
  const overTam = f.outside > 0 && j.high > 0 && limit > j.high ? limit - j.high : 0;
  const person = ({ id, type }) =>
    type === 'external'
      ? t('Người tuyển ngoài ', 'External hire ') + id
      : (type === 'internal' ? db.people : db.candidates).find((p) => p.id === id)?.name || '—';

  const saveLine = (i, key, value) => {
    const next = people.map((_, n) => ({
      ...(v.costRows?.[n] || {}),
      ...(key === 'high' && rows[n]?.high ? { high: rows[n].high } : {}),
    }));
    next[i] = { ...next[i], [key]: value };
    patch({
      costRows: next,
      ...(key === 'high' ? { budget: Math.max(...next.map((r) => Number(r.high) || 0)) || '' } : {}),
    });
  };
  const setSalary = (value) =>
    patch({ budget: value, costRows: v.costRows?.map(({ high, ...row }) => row) });
  const input = (name, label, value, change, min = 1) => (
    <input
      type="number"
      name={name}
      aria-label={label}
      required
      min={min}
      step="any"
      value={value ?? ''}
      onChange={(e) => change(e.target.value)}
    />
  );
  const bare = (k, label, type, opts) => field(k, '', type, { 'aria-label': label, ...opts });


  const rateLabel = t('Giá bán cho khách / tháng', 'Client rate / month'),
    payLabel = t('Lương offer tối đa / tháng', 'Maximum offer salary / month');
  const use = (value) =>
    cpo && (
      <button type="button" onClick={() => setSalary(String(value))}>
        {t('Dùng', 'Use')}
      </button>
    );
  const note = (text, warn, extra) => (
    <span className={'decHint' + (warn ? ' warn' : '')}>
      {text}
      {extra}
    </span>
  );
  const payNote = ceiling > 0 && ceiling < limit && note(
    t(`Giảm còn ${usd(ceiling)} để đạt cả hai ngưỡng`, `Reduce to ${usd(ceiling)} to meet both targets`),
    true, use(ceiling),
  );
  const cell = (control, hint) => (
    <div className="decCell">
      {control}
      {hint}
    </div>
  );
  const minimum = Math.max(1, j.selected.length);
  const plans = cpo
    ? []
    : Array.from({ length: Math.max(0, j.qty - minimum + 1) }, (_, i) => j.qty - i).filter(
        (n) => !j.rejectedPlans?.[n],
      );
  // Headcount is decided where it multiplies: in the People column of the sheet.
  const headcount = cpo ? (
    bare('funded', l.tr('Approved headcount'), 'number', { min: minimum, max: j.qty })
  ) : plans.length > 1 ? (
    <select
      name="funded"
      aria-label={l.tr('Approved headcount')}
      value={Number(v.funded)}
      onChange={(e) => patch({ funded: Number(e.target.value),seatIds:undefined })}
    >
      {plans.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  ) : (
    count
  );
  const rest =
    !cpo && count < j.funded
      ? note(t(`CPO đề xuất ${j.funded} người`, `The CPO proposed ${j.funded}`))
      : j.qty > count && count > 0
      ? note(
          t(
            `${j.qty - count} người còn lại cần phương án xử lý`,
            `${j.qty - count} remaining positions need a decision`,
          ),
        )
      : j.partial &&
        note(
          t(
            `Phần còn lại. Đã duyệt ${j.partial.approved}/${j.partial.asked} người ngày ${l.day(j.partial.at)}`,
            `Remainder. ${j.partial.approved} of ${j.partial.asked} approved on ${l.day(j.partial.at)}`,
          ),
        );

  const perPerson = !f.internal && limit > 0 && !rows.some((r) => r.high !== rows[0].high);
  const money = (n) => usd(n == null || !Number.isFinite(+n) || !n ? null : Math.round(n));
  const tone = (m) => (m == null ? undefined : m + 1e-9 < x.targetGM ? 'bad' : 'good');
  const missing = decision.total && decision.gm == null ? t('GM / DM không áp dụng','GM / DM not applicable') : unpriced
    ? t('Nhập giá bán và lương để tính', 'Enter the client rate and salary')
    : gm == null
      ? t('Nhập chi phí nhân sự nội bộ để tính', 'Enter the internal staff cost')
      : null;
  // The margin TAM's own numbers would give, quoted beside the approved one.
  const asked =
    perPerson && j.high > 0 && j.hmRate > 0
      ? { cost: Math.round(j.high * (1 + overhead / 100)), rate: Number(j.hmRate) }
      : null;
  const askedMargin = asked ? (100 * (asked.rate - asked.cost)) / asked.rate : null;
  const mark = (m) =>
    m == null ? '—' : <b className={tone(m)}>{percent(m, x.targetGM, l.locale)}</b>;

  // Revenue, cost and profit in one sheet: each line is a unit amount, a headcount and
  // their product, so a salary typed in a row moves the totals right under it.
  const origin = (type) =>
    type === 'internal' ? t('Nội bộ', 'Internal') : type === 'pool' ? 'Talent Pool' : t('Tuyển ngoài', 'External');
  const outside = people.map((p, i) => i).filter((i) => people[i].type !== 'internal');
  const highOf = (i) =>
    rows[i]?.high ?? ((people[i].type === 'pool' && j.poolPay?.[people[i].id]) || limit);
  const uneven = outside.some((i) => Number(highOf(i)) !== Number(highOf(outside[0])));
  const split = outside.length > 1 && (each || uneven);
  const named = (name, source) => (
    <>
      {name}
      {source && <small>{source}</small>}
    </>
  );
  const toggle = outside.length > 1 && (cpo || !uneven) && (
    <button
      type="button"
      className="link"
      onClick={() => {
        if (split && cpo) setSalary(String(limit ?? ''));
        setEach(!split);
      }}
    >
      {split
        ? cpo
          ? t('Dùng chung một mức lương', 'Use one salary for all')
          : t('Gộp lại', 'Group')
        : cpo
          ? t('Đặt riêng từng người', 'Set per person')
          : t('Xem từng người', 'Show each person')}
    </button>
  );
  const tamRange =
    j.high > 0 &&
    outside.some((i) => Number(highOf(i)) !== Number(j.high)) &&
    note(t(`TAM đề xuất ${usd(j.low)} – ${usd(j.high)}`, `TAM proposed ${usd(j.low)} – ${usd(j.high)}`));
  const sum = (list) => list.reduce((a, i) => a + Number(costOf(i, people[i].type) || 0), 0);
  const same = outside.every(
    (i) => Number(costOf(i, people[i].type)) === Number(costOf(outside[0], people[outside[0]].type)),
  );
  const kinds = [...new Set(outside.map((i) => origin(people[i].type)))];
  const ledger = [
    {
      key: 'rate',
      name: rateLabel,
      unit: cpo
        ? bare('monthly', l.tr('Client rate (USD/month, optional)'), 'number', {
            min: 0.01,
            step: 'any',
            required: false,
            disabled: app.access.field('rate') !== 2,
          })
        : usd(draft.monthly),
      qty: headcount,
      total: money(f.revenue),
      hint: (
        <>
          {j.hmRate > 0 &&
            Number(draft.monthly) !== Number(j.hmRate) &&
            note(t(`HM đề xuất ${usd(j.hmRate)}`, `HM proposed ${usd(j.hmRate)}`))}
          {rest}
        </>
      ),
    },
    ...people.map((p, i) => {
      if (p.type !== 'internal') return null;
      const current = db.people.find((x) => x.id === p.id)?.monthlyCost;
      return {
        key: 'in' + i,
        name: named(person(p), origin(p.type)),
        salary: '—',
        cost: cpo
          ? input(
              'cost-' + i,
              t('Chi phí mỗi tháng của ', 'Monthly cost of ') + person(p),
              v.costRows?.[i]?.cost ?? current ?? v.internalCost,
              (value) => saveLine(i, 'cost', value),
              0.01,
            )
          : usd(costOf(i, 'internal')),
        qty: 1,
        total: money(costOf(i, 'internal')),
        hint:
          current > 0 &&
          Number(costOf(i, 'internal')) !== Number(current) &&
          note(t(`Chi phí hiện tại ${usd(current)}`, `Current cost ${usd(current)}`)),
      };
    }),
    ...(split
      ? outside.map((i, n) => {
          const p = people[i];
          return {
            key: 'out' + i,
            name: named(person(p), origin(p.type)),
            salary: cpo
              ? input(
                  'high-' + i,
                  t('Lương offer tối đa của ', 'Maximum salary of ') + person(p),
                  v.costRows?.[i]?.high ?? ((p.type === 'pool' && j.poolPay?.[p.id]) || v.budget),
                  (value) => saveLine(i, 'high', value),
                )
              : usd(highOf(i)),
            cost: money(costOf(i, p.type)),
            qty: 1,
            total: money(costOf(i, p.type)),
            hint: n === 0 && (
              <>
                {tamRange}
                {toggle}
              </>
            ),
          };
        })
      : outside.length
        ? [
            {
              key: 'out',
              name: named(payLabel, kinds.join(', ')),
              salary: cell(
                cpo ? input('budget', payLabel, v.budget, setSalary) : usd(limit),
                overTam > 0 &&
                  note(t(`Cao hơn TAM ${usd(overTam)}`, `${usd(overTam)} above TAM`), true),
              ),
              cost: same ? money(costOf(outside[0], people[outside[0]].type)) : '—',
              qty: outside.length,
              total: money(sum(outside)),
              hint: (
                <>
                  {payNote}
                  {tamRange}
                  {toggle}
                </>
              ),
            },
          ]
        : []),
  ].filter(Boolean);
  const totals = [
    {
      key: 'cost',
      name: t('Tổng chi phí / tháng', 'Total cost / month'),
      qty: count,
      total: money(f.total),
    },
    {
      key: 'profit',
      name: t('Lãi gộp / tháng', 'Gross profit / month'),
      total: money(f.revenue && f.total ? f.revenue - f.total : null),
    },
    {
      key: 'margin',
      name: t('Biên lợi nhuận gộp (GM)', 'Gross margin (GM)'),
      total: investment ? '—' : mark(gm),
      hint: (
        <>
          {missing
            ? note(missing, true)
            : below
              ? note(t(`Dưới ${pc(x.targetGM)}, cần CEO duyệt`, `Below ${pc(x.targetGM)}, needs the CEO`), true)
              : note(t(`Tối thiểu ${pc(x.targetGM)}`, `Minimum ${pc(x.targetGM)}`))}
          {askedMargin != null &&
            Math.abs(askedMargin - (f.margin ?? askedMargin)) > 0.05 &&
            note(
              t(
                `Theo đề xuất của TAM: ${percent(askedMargin, x.targetGM, l.locale)}`,
                `At TAM's proposal: ${percent(askedMargin, x.targetGM, l.locale)}`,
              ),
            )}
        </>
      ),
    },
    {
      key: 'directMargin',
      name: t('Biên trực tiếp (DM)', 'Direct margin (DM)'),
      total: pc(decision.dm),
      hint: investment ? note(missing) : decision.route === 'blocked'
        ? note(l.tr('Check financial policy.'), true)
        : note(t('Mục tiêu ', 'Target ') + pc(targetDM), decision.dm < targetDM),
    },
    x.revenue != null &&
      x.total != null && {
        key: 'term',
        name: t('Lãi gộp cả kỳ', 'Gross profit, full term'),
        total: money(x.revenue - x.total),
        hint: note(
          x.costDuration > x.duration
            ? t(
                `Tính phí ${num(x.duration)} tháng, trả lương ${num(x.costDuration)} tháng`,
                `Billed ${num(x.duration)} months, paid ${num(x.costDuration)}`,
              )
            : t(`${num(x.duration)} tháng tính phí`, `${num(x.duration)} billable months`),
        ),
      },
    x.margin != null &&
      f.margin != null &&
      Math.abs(x.margin - f.margin) > 0.05 && {
        key: 'termMargin',
        name: t('Biên lợi nhuận cả kỳ', 'Margin, full term'),
        total: mark(x.margin),
      },
  ].filter(Boolean);
  const heads = [
    t('Khoản', 'Item'),
    t('Lương / tháng', 'Salary / month'),
    t('Chi phí / tháng', 'Cost / month'),
    t('Số người', 'People'),
    t('Tổng / tháng', 'Total / month'),
    t('Ghi chú', 'Note'),
  ];
  const line = (r, sumRow) => (
    <tr key={r.key} className={sumRow ? 'ledgerSum' : undefined} data-row={r.key}>
      <th scope="row">{r.name}</th>
      {r.unit !== undefined ? (
        <td colSpan={2} data-label={heads[2]}>
          {r.unit}
        </td>
      ) : (
        <>
          <td data-label={heads[1]}>{r.salary}</td>
          <td data-label={heads[2]} className="num">
            {r.cost}
          </td>
        </>
      )}
      <td data-label={heads[3]} className="num">
        {r.qty}
      </td>
      <td data-label={heads[4]} className="num decResult">
        {r.total}
      </td>
      <td className="decNote">{r.hint || null}</td>
    </tr>
  );

  const options = sourcingOptions({
    db,
    j,
    count,
    staff,
    f,
    overhead,
    salary: Number(limit || j.high) || 0,
    rate: Number(draft.monthly) || 0,
  });
  const base = proposedKind(j, count);
  const wanted = j.askedOption?.kind;
  const chosen = options.some((o) => o.kind === v.option && !o.blocked) ? v.option : base;
  const other = chosen !== base;
  // The CEO has no people tab: what TAM and the CPO each put forward sits in the option
  // table, under the option they proposed. The CPO line is read from the request as
  // submitted, so it stays put while the CEO tries another headcount.
  const proposals = () => {
    const plan = scenario(j);
    const sent = requestApproval(db, j);
    const floor = limits(db, j, plan).targetGM;
    const goal = policyFor(db, j).targetDM;
    const names = (ids, list, source) =>
      (ids || []).map((id) => list.find((p) => p.id === id)?.name).filter(Boolean).map((n) => `${n} (${source})`);
    const why = reasons(db, j).map((flag) =>
      flag === 'Requested by CPO'
        ? t('CPO chủ động trình', 'Sent up by the CPO')
        : flag === 'Below margin target'
          ? t(`Biên lợi nhuận gộp dưới mức yêu cầu ${pc(floor)}`, `Gross margin below the ${pc(floor)} target`)
          : l.tr(flag),
    );
    if (sent.dm != null && Number.isFinite(+goal) && sent.dm + 1e-9 < goal)
      why.push(t(`Biên trực tiếp dưới mục tiêu ${pc(goal)}`, `Direct margin below the ${pc(goal)} target`));
    const row = (who, facts, texts) => (
      <tr key={who} className="proposalLine" data-by={who}>
        <th scope="row">{who}</th>
        <td colSpan={5}>
          <span className="proposalFacts">
            {facts.filter(([text]) => text).map(([text, warn]) => (
              <span key={text} className={warn ? 'warn' : undefined}>{text}</span>
            ))}
          </span>
          {texts.filter(Boolean).map((text) => <p key={text}>{text}</p>)}
        </td>
      </tr>
    );
    return [
      row('TAM', [
        [[...names(j.selected, db.people, t('nội bộ', 'internal')), ...names(j.talentIds, db.candidates, 'Talent Pool')].join(', ')],
        [j.high > 0 && t('Lương offer đề xuất ', 'Proposed offer salary ') + usd(j.low) + ' – ' + usd(j.high)],
        [j.owner && t('Chuyên viên tuyển dụng ', 'Recruiter ') + j.owner],
      ], [j.benchReason]),
      row('CPO', [
        [j.recommendation?.opposed && t('Không đồng ý với phương án', 'Objects to this plan'), true],
        [t(`Duyệt ${j.recommendation?.count ?? plan.count}/${j.qty} người`, `Approve ${j.recommendation?.count ?? plan.count} of ${j.qty}`)],
        [plan.outside > 0 && j.budget > 0 && t('Lương offer tối đa ', 'Maximum offer salary ') + usd(j.budget)],
        ...why.map((text) => [text, true]),
      ], [...new Set([j.recommendation?.reason, j.cpoNote])]),
    ];
  };
  return (
    <div className="decPane">
      {j.reason && (cpo || j.reason !== j.cpoNote) && <blockquote>{j.reason}</blockquote>}

      <table className="decTable optionTable" aria-label={t('Chọn phương án', 'Choose an option')}>
        <thead>
          <tr>
            {[
              t('Phương án', 'Option'),
              t('Nguồn', 'Sources'),
              t('Chi phí / tháng', 'Cost / month'),
              t('Lãi gộp / tháng', 'Profit / month'),
              t('Biên', 'Margin'),
              t('Lưu ý', 'Note'),
            ].map((h, n) => (
              <th key={h} scope="col" className={n > 1 && n < 5 ? 'num' : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {options.map((o) => {
            const name = optionName(o.kind, t);
            const mixOf = [
              o.internal > 0 && o.internal + t(' nội bộ', ' internal'),
              o.outside > 0 && o.outside + t(' tuyển ngoài', ' external'),
            ]
              .filter(Boolean)
              .join(', ');
            const warn =
              o.blocked === 'short'
                ? t(
                    `Chỉ ${o.available}/${o.kind === 'mix' ? 1 : count} người nội bộ khớp và rảnh`,
                    `Only ${o.available} of ${o.kind === 'mix' ? 1 : count} internal people match and are free`,
                  )
                : o.blocked === 'single'
                  ? t('Cần từ 2 người trở lên', 'Needs two or more people')
                  : o.blocked === 'unpriced'
                    ? t('TAM chưa đề xuất mức lương', 'TAM has not proposed a salary')
                    : o.estimate && o.margin != null && o.margin + 1e-9 < x.targetGM
                      ? t(`Biên dưới ${pc(x.targetGM)}`, `Margin below ${pc(x.targetGM)}`)
                      : o.estimate && o.kind === 'external' && o.available > 0
                        ? t(
                            `Có ${o.available} người nội bộ khớp, cần ghi lý do`,
                            `${o.available} internal ${o.available === 1 ? 'person matches' : 'people match'}, give a reason`,
                          )
                        : null;
            return (
              <React.Fragment key={o.kind}>
              <tr
                data-option={o.kind}
                data-chosen={chosen === o.kind || undefined}
                data-blocked={!!o.blocked || undefined}
              >
                <th scope="row">
                  <label>
                    <input
                      type="radio"
                      name="option"
                      aria-label={name}
                      checked={chosen === o.kind}
                      disabled={!!o.blocked}
                      onChange={() => patch({ option: o.kind })}
                    />
                    <span>{name}</span>
                  </label>
                  {o.proposed && <em className="proposedTag">{t('TAM đề xuất', 'TAM proposal')}</em>}
                  {wanted === o.kind && !o.proposed && (
                    <em className="proposedTag asked">
                      {j.askedOption.by} {t('yêu cầu', 'asked')}
                    </em>
                  )}
                  {o.estimate && !o.blocked && <small>{t('Ước tính', 'Estimate')}</small>}
                </th>
                <td data-label={t('Nguồn', 'Sources')}>{o.blocked ? '—' : mixOf}</td>
                <td data-label={t('Chi phí / tháng', 'Cost / month')} className="num">
                  {money(o.total)}
                </td>
                <td data-label={t('Lãi gộp / tháng', 'Profit / month')} className="num">
                  {money(o.profit)}
                </td>
                <td data-label={t('Biên', 'Margin')} className="num">
                  {mark(o.margin)}
                </td>
                <td className="decNote">{warn && note(warn, true)}</td>
              </tr>
              {!cpo && o.kind === base && proposals()}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {other ? (
        <p className="optionAway" role="status">
          {cpo
            ? t(
                `Phương án ${optionName(chosen, t)} khác đề xuất của TAM. Yêu cầu sẽ quay về TAM để chọn lại người, số tiền trên là ước tính.`,
                `${optionName(chosen, t)} differs from the TAM proposal. The request goes back to TAM to pick the people; the amounts above are estimates.`,
              )
            : t(
                `Phương án ${optionName(chosen, t)} khác phương án đang trình. Yêu cầu sẽ quay về CPO, số tiền trên là ước tính.`,
                `${optionName(chosen, t)} differs from the submitted option. The request goes back to the CPO; the amounts above are estimates.`,
              )}
        </p>
      ) : (
        <>
      <details className="reqBreakdown" ref={breakdown}>
      <summary>{t('Chi tiết tài chính và điều chỉnh mức duyệt', 'Financial details and approval limits')}</summary>
      {decision.route === 'blocked' && (
        <p className="finWarning" role="alert">
          {!hasFinancialPolicy(policy)
            ? t('Kiểm tra ngưỡng GM, DM và tỷ lệ chi phí trong chính sách tài chính.', 'Check GM, DM and overhead settings.')
            : unpriced ? missing
            : t('Kiểm tra chi phí từng suất, kỳ tính và căn cứ hợp đồng hoặc ngân sách đầu tư.', 'Check seat costs, duration and contract or investment data.')}
        </p>
      )}
      <table
        className="decTable ledger"
        aria-label={t('Doanh thu, chi phí, lợi nhuận', 'Revenue, cost and profit')}
      >
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{ledger.map((r) => line(r))}</tbody>
        <tbody>{totals.map((r) => line(r, true))}</tbody>
      </table>

      </details>
      {cpo && (
        <div className="finActions">
          {decision.route !== 'blocked' && (v.escalate || !needsCEO) && check('escalate', t('Gửi CEO', 'Request CEO review'))}
          {f.pool > 0 &&
            check('fallback', l.tr('Allow external sourcing if Talent Pool falls through'))}
          {field(
            'cpoNote',
            needsCEO
              ? t('Lý do trình CEO (bắt buộc)', 'Reason for the CEO (required)')
              : t('Ghi chú', 'Note'),
            'area',
            { required: needsCEO },
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
}

// What TAM put forward: it is about people, so it opens the CPO's People tab.
function Proposal({ t, l, j, f }) {
  const asks = { internal: j.selected?.length || 0, pool: j.talentIds?.length || 0 };
  asks.open = Math.max(0, j.qty - asks.internal - asks.pool);
  const mix = [
    asks.internal && t(`dùng ${asks.internal} người nội bộ`, `${asks.internal} internal`),
    asks.pool && t(`${asks.pool} người từ Talent Pool`, `${asks.pool} from Talent Pool`),
    asks.open &&
      t(`tuyển ngoài ${asks.open} người`, `${asks.open} external ${asks.open === 1 ? 'hire' : 'hires'}`),
  ]
    .filter(Boolean)
    .join(', ');
  const rows = [
    [t('Nguồn nhân sự', 'Sourcing'), mix && mix[0].toUpperCase() + mix.slice(1)],
    [l.tr('Recruiter'), j.owner],
    [l.tr('Required by'), j.due && l.fullDate(j.due)],
    [
      t('Lương offer đề xuất nếu phải tuyển ngoài', 'Proposed salary if hiring becomes necessary'),
      !f.outside && j.high > 0 && usd(j.low) + ' – ' + usd(j.high),
    ],
    [t('Lý do của TAM', 'TAM reason'), j.benchReason],
  ].filter(([, value]) => value);
  if (!rows.length) return null;
  // Short facts sit two to a line; a long one takes the whole line.
  const lines = [];
  for (const row of rows) {
    const wide = String(row[1]).length > 48;
    const last = lines.at(-1);
    if (!wide && last && last.length === 1 && !last[0][2]) last.push(row);
    else lines.push([[...row, wide]]);
  }
  return (
    <div className="decPane tamProposal">
      <h3>{t('Đề xuất của TAM', 'TAM proposal')}</h3>
      <table className="decTable decPairs" aria-label={t('Đề xuất của TAM', 'TAM proposal')}>
        <tbody>
          {lines.map((pair) => (
            <tr key={pair[0][0]}>
              {pair.map(([name, value]) => (
                <React.Fragment key={name}>
                  <th scope="row">{name}</th>
                  <td colSpan={pair.length === 1 ? 3 : 1}>{value}</td>
                </React.Fragment>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
