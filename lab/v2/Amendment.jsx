import React from 'react';
import { useLanguage } from './i18n.js';
import { reviewEdit, amendmentRoute } from './amendments.js';
import { scenario } from './decision.js';
import { targetGM } from './approvalFinance.js';
import { Compare, DecisionBar, Margin, usd } from './requests/DecisionParts.jsx';
export function Amendment({ j, d, inline = false }) {
  const { tr, locale, lang, fullDate } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en),
    a = j.amendment;
  const [monthly, set] = React.useState(a?.changes?.monthly ?? j.monthly ?? '');
  if (!a && !d.canReview('CPO')) return null;
  if (!a && (j.changeSource || d.access.field('rate') !== 2)) return null;
  const role = a?.gate || 'CPO';
  const submit = (v) =>
    d.write(
      [
        v.reject && role==='CEO'
          ? 'Change declined'
          : role === 'CPO' && !v.direct
            ? 'Change sent to the CEO'
            : 'Change approved',
        j.title,
      ],
      (db) => {
        const job = db.jobs.find((x) => x.id === j.id);
        if (!a) job.amendment = { changes: {}, gate: 'CPO', role: 'CPO', time: Date.now() };
        reviewEdit(job, role, { ...v, actor: d.access.user?.name }, db);
      },
    );
  const own = d.canReview(role);
  const editRate = own && role === 'CPO' && d.access.field('rate') === 2;
  const rate = editRate ? Number(monthly) || null : (a?.changes?.monthly ?? j.monthly);
  const now = scenario(j),
    f = scenario({ ...j, monthly: rate }),
    floor = targetGM(d.db);
  const direct=role==='CPO' && amendmentRoute(d.db,j,{...a?.changes,monthly:rate})==='cpo';
  const changedRate = Number(rate) !== Number(j.monthly);
  const ceiling = Math.floor(
    (Number(rate) * (1 - floor / 100)) / (1 + Number(d.db.rules?.overhead ?? 20) / 100),
  );
  // Offers a lower ceiling pushes back to the approvers.
  const affected =
    changedRate && ceiling > 0
      ? d.candidates.filter(
          (c) =>
            c.job === j.id &&
            ['Draft', 'Returned', 'Approved'].includes(c.offer?.state) &&
            c.offer.salary > ceiling,
        )
      : [];
  const show = (k, v) =>
    v == null || v === ''
      ? '—'
      : Array.isArray(v)
        ? v.map(tr).join(', ')
        : /^\d{4}-\d{2}-\d{2}$/.test(v)
          ? fullDate(v)
          : typeof v === 'object'
            ? Object.entries(v).map((x) => x.join(': ')).join(', ')
            : String(v);
  const body = (
    <div className="decPane">
      {own ? (
        <>
        <Compare
          label={tr('Request changes')}
          columns={[t('Khoản', 'Term'), t('Hiện tại', 'Current'), t('Đề nghị', 'Requested')]}
          rows={[
            (editRate || Object.hasOwn(a?.changes || {}, 'monthly')) && [
              t('Giá bán cho khách / tháng', 'Client rate / month'),
              usd(j.monthly),
              editRate ? (
                <input
                  name="monthly"
                  aria-label={tr('Client rate (USD/month, optional)')}
                  type="number"
                  min={0.01}
                  step="any"
                  value={monthly}
                  onChange={(e) => set(e.target.value)}
                />
              ) : (
                <b>{usd(rate)}</b>
              ),
            ],
            ...Object.entries(a?.changes || {})
              .filter(([k]) => k !== 'monthly')
              .map(([k, v]) => [tr(k), show(k, j[k]), <b>{show(k, v)}</b>]),
            changedRate &&
              j.budget &&
              ceiling > 0 &&
              ceiling < j.budget && [
                t('Lương offer tối đa / tháng', 'Maximum offer salary / month'),
                usd(j.budget),
                <b>{usd(ceiling)}</b>,
              ],
            a?.note && [t('Lý do của CPO', 'CPO reason'), a.note],
            affected.length > 0 && [
              t('Offer phải duyệt lại', 'Offers to approve again'),
              t('Đang đạt', 'Within limit now'),
              affected.map((c) => c.name + ' (' + usd(c.offer.salary) + ')').join(', '),
            ],
            changedRate && [
              t('Lãi gộp / tháng', 'Gross profit / month'),
              usd(now.profit == null ? null : Math.round(now.profit)),
              usd(f.profit == null ? null : Math.round(f.profit)),
            ],
            changedRate && [
              t('Biên lợi nhuận', 'Margin'),
              <Margin value={now.margin} floor={floor} locale={locale} />,
              <Margin value={f.margin} floor={floor} locale={locale} />,
            ],
          ]}
        />
          <DecisionBar
            approveLabel={tr(role === 'CPO' && !direct ? 'Send to CEO' : 'Approve changes')}
            approve={(reason) =>
              submit({ reason, ...(editRate ? { monthly } : {}), direct })
            }
            reason="required"
            reasonLabel={tr('Reason')}
            rejectLabel={a ? role==='CPO' ? t('Không đồng ý và trình CEO','Oppose and submit to CEO') : tr('Decline') : null}
            reject={a ? (reason) => submit({ reason, reject: true }) : null}
          />
        </>
      ) : (
        <p>
          {tr(a?.gate === 'CEO' ? 'Awaiting CEO approval' : 'Awaiting CPO approval')}
        </p>
      )}
    </div>
  );
  if (inline) return body;
  return (
    <details open={!!a}>
      <summary>{tr(a ? 'Request changes' : 'Revise selling rate')}</summary>
      {body}
    </details>
  );
}
