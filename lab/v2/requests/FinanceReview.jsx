import React from 'react';
import { JobSummary } from '../JobSummary.jsx';
import { limits, lines } from '../approvalFinance.js';
import { scenario } from '../decision.js';
import { financials } from '../evaluation.js';
import { By, Compare, percent, usd } from './DecisionParts.jsx';
import './finance-review.css';

export function FinanceReview({ common, section, select }) {
  const { t, j, l, v, db, cpo, app, f, draft, flags, needsCEO, field, patch, check, unpriced, staff, pool } =
    common;
  const tabs = [
    ['finance', t('Quyết định', 'Decision')],
    ['sources', t('Nhân sự', 'People')],
    ['summary', t('Yêu cầu', 'Request')],
    ['history', t('Lịch sử', 'History')],
  ];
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
        key={section}
        role="tabpanel"
        aria-label={tabs.find(([id]) => id === section)?.[1]}
        className="finBody"
      >
        {section === 'finance' ? (
          <DecisionTab
            {...{ t, j, l, v, db, cpo, app, f, draft, flags, needsCEO, field, patch, check, unpriced }}
          />
        ) : (
          <>
            <JobSummary section={section} review j={j} d={app} funded={cpo ? f.count : j.funded} />
            {section === 'sources' && <Unpicked {...{ t, l, j, staff, pool }} />}
          </>
        )}
      </article>
    </>
  );
}

function DecisionTab({ t, j, l, v, db, cpo, app, f, draft, flags, needsCEO, field, patch, check, unpriced }) {
  const x = limits(db, draft, f);
  const [each, setEach] = React.useState(false);
  const num = (n) => n.toLocaleString(l.locale, { maximumFractionDigits: 2 });
  const pc = (n) =>
    n == null ? '—' : n.toLocaleString(l.locale, { maximumFractionDigits: 1 }) + '%';
  const count = Math.min(j.qty, Math.max(0, Math.floor(f.count) || 0));
  const people = lines(j, count);
  const overhead = Number(draft.overhead ?? db.rules?.overhead ?? 20);
  const gm = x.margin ?? f.margin;
  const below = gm != null && gm + 1e-9 < x.targetGM;
  const rows = draft.costRows || [];
  const costOf = (i, type) => rows[i]?.cost || (type === 'internal' ? j.internalCost || j.cost : j.cost);
  const insideCost = people.reduce(
    (sum, { type }, i) => (type === 'internal' ? sum + Number(costOf(i, type) || 0) : sum),
    0,
  );
  // Highest salary for new hires that still keeps the minimum margin.
  const monthlyCap = x.max ?? (f.revenue ? f.revenue * (1 - x.targetGM / 100) : null);
  const ceiling =
    monthlyCap != null && f.outside > 0
      ? Math.floor((monthlyCap - insideCost) / f.outside / (1 + overhead / 100))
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

  const why = flags.map((r) =>
    r === 'Below margin target'
      ? t(`Biên lợi nhuận dưới ${pc(x.targetGM)}`, `Margin below ${pc(x.targetGM)}`)
      : r === 'Requested by CPO'
        ? t('CPO chủ động trình CEO', 'Sent up by the CPO')
        : l.tr(r),
  );

  const rateLabel = t('Giá bán cho khách / tháng', 'Client rate / month'),
    payLabel = t('Lương offer tối đa / tháng', 'Maximum offer salary / month'),
    countLabel = t('Số người', 'Headcount'),
    budgetLabel = t('Nguồn ngân sách', 'Budget source');
  const use = (value) =>
    cpo && (
      <button type="button" onClick={() => setSalary(String(value))}>
        {t('Dùng', 'Use')}
      </button>
    );
  const ceoOnly = t('Cần CEO duyệt', 'Needs the CEO');
  const note = (text, warn, extra) => (
    <span className={'decHint' + (warn ? ' warn' : '')}>
      {text}
      {extra}
    </span>
  );
  // Advice sits on the row of the number it is about.
  const payNote =
    below && ceiling > 0 && ceiling < limit
      ? note(
          t(
            `Giảm còn ${usd(ceiling)} để đạt ${pc(x.targetGM)}`,
            `${usd(ceiling)} reaches ${pc(x.targetGM)}`,
          ),
          true,
          use(ceiling),
        )
      : !below && gm != null && ceiling > limit
        ? note(
            t(
              `Tối đa ${usd(ceiling)} để giữ biên ${pc(x.targetGM)}`,
              `Up to ${usd(ceiling)} keeps ${pc(x.targetGM)}`,
            ),
            false,
            use(ceiling),
          )
        : null;
  const cell = (control, hint) => (
    <div className="decCell">
      {control}
      {hint}
    </div>
  );
  const terms = [
    [
      countLabel,
      <By who="HM">{j.qty}</By>,
      cpo
        ? bare('funded', l.tr('Approved headcount'), 'number', {
            min: Math.max(1, j.selected.length),
            max: j.qty,
          })
        : j.funded,
      j.qty > count && count > 0
        ? note(
            t(
              `${j.qty - count} người còn lại quay về CPO duyệt sau`,
              `${j.qty - count} remaining return to the CPO later`,
            ),
          )
        : j.partial &&
          note(
            t(
              `Phần còn lại. Đã duyệt ${j.partial.approved}/${j.partial.asked} người ngày ${l.day(j.partial.at)}`,
              `Remainder. ${j.partial.approved} of ${j.partial.asked} approved on ${l.day(j.partial.at)}`,
            ),
          ),
    ],
    [
      budgetLabel,
      '—',
      cpo ? bare('status', l.tr('Budget source'), ['Budgeted', 'Unbudgeted']) : l.tr(j.status || '—'),
      cpo && flags.includes('Unbudgeted') && note(ceoOnly, true),
      true,
    ],
  ];

  const perPerson = !f.internal && limit > 0 && !rows.some((r) => r.high !== rows[0].high);
  const money = (n) => usd(n == null || !Number.isFinite(+n) || !n ? null : Math.round(n));
  const tone = (m) => (m == null ? undefined : m + 1e-9 < x.targetGM ? 'bad' : 'good');
  const missing = unpriced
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
    j.high > 0 && note(t(`TAM đề xuất ${usd(j.low)} – ${usd(j.high)}`, `TAM proposed ${usd(j.low)} – ${usd(j.high)}`));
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
      qty: count,
      total: money(f.revenue),
      hint: j.hmRate > 0 && note(t(`HM đề xuất ${usd(j.hmRate)}`, `HM proposed ${usd(j.hmRate)}`)),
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
        hint: current > 0 && note(t(`Chi phí hiện tại ${usd(current)}`, `Current cost ${usd(current)}`)),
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
      hint:
        outside.length > 0 &&
        note(t(`Lương + ${pc(overhead)} chi phí ngoài lương`, `Salary + ${pc(overhead)} overhead`)),
    },
    {
      key: 'profit',
      name: t('Lãi gộp / tháng', 'Gross profit / month'),
      total: money(f.revenue && f.total ? f.revenue - f.total : null),
    },
    {
      key: 'margin',
      name: t('Biên lợi nhuận', 'Margin'),
      total: mark(f.margin),
      hint: (
        <>
          {missing
            ? note(missing, true)
            : cpo && flags.includes('Below margin target')
              ? note(t(`Dưới ${pc(x.targetGM)}, cần CEO duyệt`, `Below ${pc(x.targetGM)}, needs the CEO`), true)
              : note(t(`Tối thiểu ${pc(x.targetGM)}`, `Minimum ${pc(x.targetGM)}`))}
          {askedMargin != null &&
            note(
              t(
                `Theo đề xuất của TAM: ${percent(askedMargin, x.targetGM, l.locale)}`,
                `At TAM's proposal: ${percent(askedMargin, x.targetGM, l.locale)}`,
              ),
            )}
        </>
      ),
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

  // What TAM put forward, whatever number the approver is trying out above.
  const asks = {
    internal: j.selected?.length || 0,
    pool: j.talentIds?.length || 0,
  };
  asks.open = Math.max(0, j.qty - asks.internal - asks.pool);
  const sourcing = [
    asks.internal && t(`dùng ${asks.internal} người nội bộ`, `${asks.internal} internal`),
    asks.pool && t(`${asks.pool} người từ Talent Pool`, `${asks.pool} from Talent Pool`),
    asks.open &&
      t(`tuyển ngoài ${asks.open} người`, `${asks.open} external ${asks.open === 1 ? 'hire' : 'hires'}`),
  ].filter(Boolean);
  const minimum = Math.max(1, j.selected.length);
  const plans = cpo
    ? []
    : Array.from({ length: Math.max(0, j.funded - minimum + 1) }, (_, i) => j.funded - i).filter(
        (n) => !j.rejectedPlans?.[n],
      );
  const mix = sourcing.join(', ');
  const proposal = [
    [t('Nguồn nhân sự', 'Sourcing'), mix && mix[0].toUpperCase() + mix.slice(1)],
    [l.tr('Recruiter'), j.owner],
    [l.tr('Required by'), j.due && l.fullDate(j.due)],
    [
      t('Lương offer đề xuất nếu phải tuyển ngoài', 'Proposed salary if hiring becomes necessary'),
      !f.outside && j.high > 0 && usd(j.low) + ' – ' + usd(j.high),
    ],
    [t('Lý do của TAM', 'TAM reason'), j.benchReason],
  ].filter(([, value]) => value);
  return (
    <div className="decPane">
      {j.reason && <blockquote>{j.reason}</blockquote>}
      <table className="decTable decSheet" aria-label={t('Điều khoản cần duyệt', 'Terms to approve')}>
        <thead>
          <tr>
            <th scope="col">{t('Khoản', 'Term')}</th>
            <th scope="col">{t('Đề xuất', 'Proposed')}</th>
            <th scope="col">{t('CPO duyệt', 'CPO approval')}</th>
            <th scope="col">{t('Ghi chú', 'Note')}</th>
          </tr>
        </thead>
        <tbody>
          {!cpo && why.length > 0 && (
            <tr className="decWhy">
              <th scope="row">{t('Cần CEO duyệt vì', 'Needs the CEO because')}</th>
              <td colSpan={3}>{why.join(', ')}</td>
            </tr>
          )}
          {!cpo && j.cpoNote && (
            <tr>
              <th scope="row">{t('Lý do của CPO', 'CPO reason')}</th>
              <td colSpan={3}>{j.cpoNote}</td>
            </tr>
          )}
          {terms.filter(Boolean).map(([name, proposed, decided, hint, wide]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td data-label={t('Đề xuất', 'Proposed')}>{proposed}</td>
              {wide ? (
                // A control too long for its column takes the note column too.
                <td data-label={t('CPO duyệt', 'CPO approval')} colSpan={2}>
                  <div className="decWide">
                    {decided}
                    {hint}
                  </div>
                </td>
              ) : (
                <>
                  <td data-label={t('CPO duyệt', 'CPO approval')}>{decided}</td>
                  <td className="decNote">{hint}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <h3>{t('Doanh thu, chi phí, lợi nhuận', 'Revenue, cost and profit')}</h3>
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

      {proposal.length > 0 && (
        <>
          <h3>{t('Đề xuất của TAM', 'TAM proposal')}</h3>
          <table className="decTable decSheet" aria-label={t('Đề xuất của TAM', 'TAM proposal')}>
            <tbody>
              {proposal.map(([name, value]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {plans.length > 1 && (
        <>
          <h3>{t('Chọn số người duyệt', 'Choose how many to approve')}</h3>
          <table
            className="decTable numbers"
            aria-label={t('So sánh phương án', 'Compare decisions')}
          >
            <thead>
              <tr>
                {[
                  t('Phương án', 'Plan'),
                  t('Nguồn', 'Sources'),
                  t('Chi phí / tháng', 'Cost / month'),
                  t('Lãi gộp / tháng', 'Profit / month'),
                  t('Biên', 'Margin'),
                ].map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plans.map((n) => {
                const plan = scenario({ ...j, funded: n });
                return (
                  <tr key={n}>
                    <th scope="row">
                      <label>
                        <input
                          type="radio"
                          name="plan"
                          checked={Number(v.funded) === n}
                          onChange={() => patch({ funded: n })}
                        />
                        {n + t(' người', n === 1 ? ' person' : ' people')}
                        {n === j.funded && ' (' + t('CPO đề xuất', 'CPO proposal') + ')'}
                      </label>
                    </th>
                    <td>
                      {[
                        plan.internal && plan.internal + t(' nội bộ', ' internal'),
                        plan.pool && plan.pool + ' Talent Pool',
                        plan.open && plan.open + t(' tuyển ngoài', ' external'),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </td>
                    <td>{usd(plan.total)}</td>
                    <td>{usd(plan.profit)}</td>
                    <td>{pc(financials(j, plan).margin ?? plan.margin)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      {cpo && (
        <div className="finActions">
          {!unpriced && !below && check('escalate', t('Vẫn trình CEO duyệt', 'Send to the CEO anyway'))}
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
    </div>
  );
}

// Suitable people who were not proposed, so an approver can question an external hire.
function Unpicked({ t, l, j, staff, pool }) {
  const rest = [
    ...staff.filter((p) => !j.selected?.includes(p.id)).map((p) => [p, t('Nội bộ', 'Internal')]),
    ...pool.filter((p) => !j.talentIds?.includes(p.id)).map((p) => [p, 'Talent Pool']),
  ].filter(([p]) => p.fit.score > 0);
  if (!rest.length) return null;
  return (
    <div className="decPane unpicked">
      <h3>{t('Phù hợp nhưng TAM không chọn', 'Suitable but not proposed by TAM')}</h3>
        <Compare
          label={t('Phù hợp nhưng TAM không chọn', 'Suitable but not proposed by TAM')}
          columns={[
            t('Tên', 'Name'),
            t('Nguồn', 'Source'),
            t('Cấp bậc', 'Seniority'),
            t('Sẵn sàng từ', 'Available from'),
            t('Điểm', 'Score'),
          ]}
          rows={rest.map(([p, source]) => [
            p.name,
            source,
            p.grade || p.seniority || '—',
            p.free || p.available ? l.fullDate(p.free || p.available) : '—',
            p.fit.score + '%',
          ])}
        />
    </div>
  );
}
