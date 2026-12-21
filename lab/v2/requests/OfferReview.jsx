import React from 'react';
import { useLanguage } from '../i18n.js';
import { offerDecision } from '../model.js';
import { offerNeedsCEO } from '../candidateFlow.js';
import { targetGM } from '../approvalFinance.js';
import { terms } from '../seats.js';
import { Compare, DecisionBar, Margin, usd } from './DecisionParts.jsx';

// Offers above the approved salary that this approver can decide.
export function pendingOffers({ candidates, access, allowed, live }) {
  if (
    live ||
    !['cpo', 'ceo'].some((r) => access.has(r)) ||
    !access.can('approveOffer') ||
    !allowed('approvals') ||
    !(access.field('offer') > 0)
  )
    return [];
  return candidates.filter(
    (c) =>
      c.stage === 'Offer' &&
      c.offer?.state === 'Draft' &&
      c.offer.authorId !== access.identity &&
      (access.has('ceo') ? offerNeedsCEO(c.offer) : !offerNeedsCEO(c.offer)),
  );
}

export function OfferReview({ d, c }) {
  const { lang, locale, fullDate, tr } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const o = c.offer,
    j = d.db.jobs.find((x) => x.id === c.job) || {},
    limit = terms(j, c.seat).high,
    overhead = Number(d.db.rules?.overhead ?? 20),
    cost = (o.salary * (100 + overhead)) / 100,
    rate = Number(j.monthly)*(j.requiredPct??100)/100 || null,
    margin = o.margin??(rate ? (100 * (rate - cost)) / rate : null),
    floor = targetGM(d.db),
    approvedCost = limit ? Math.round((limit * (100 + overhead)) / 100) : null;
  const decide = (state, v = {}) =>
    d.write(
      [state === 'Approved' ? 'Offer approved' : 'Offer returned for revision', c.name],
      (n) => offerDecision(n, c.id, state, v, d.access.has('ceo') ? 'CEO' : 'CPO'),
      () => {},
    );
  return (
    <div className="decPane">
      <h2>{c.name + ': offer'}</h2>
      <Compare
        label={t('Offer cần duyệt', 'Offer to approve')}
        columns={[t('Khoản', 'Term'), t('Đã duyệt', 'Approved'), t('Offer này', 'This offer')]}
        rows={[
          [
            t('Lương offer / tháng', 'Offer salary / month'),
            limit ? t('Tối đa ', 'Up to ') + usd(limit) : '—',
            <div className="decCell">
              <b>{usd(o.salary)}</b>
              {limit > 0 && o.salary > limit && (
                <span className="decHint warn">
                  {t(
                    `Vượt mức đã duyệt ${usd(o.salary - limit)}`,
                    `${usd(o.salary - limit)} above the approved maximum`,
                  )}
                </span>
              )}
            </div>,
          ],
          ...(o.bonus ? [[t('Thưởng ký hợp đồng','Signing bonus'),usd(0),usd(o.bonus)]]:[]),
          [t('Chi phí / tháng', 'Cost / month'), usd(approvedCost), usd(Math.round(cost))],
          [t('Giá bán cho khách / tháng', 'Client rate / month'), usd(rate), usd(rate)],
          [
            t('Lãi gộp / tháng', 'Gross profit / month'),
            usd(rate && approvedCost ? rate - approvedCost : null),
            usd(rate ? Math.round(rate - cost) : null),
          ],
          [
            t('Biên lợi nhuận', 'Margin'),
            <Margin
              value={rate && approvedCost ? (100 * (rate - approvedCost)) / rate : null}
              floor={floor}
              locale={locale}
            />,
            margin == null ? (
              t('Chưa có giá bán', 'No client rate')
            ) : (
              <Margin value={margin} floor={floor} locale={locale} />
            ),
          ],
          ...[
            [
              t('Lý do duyệt lại', 'Why it is back'),
              o.recheck === 'rate' &&
                t('Giá bán cho khách đã đổi sau khi offer được duyệt', 'The client rate changed after this offer was approved'),
            ],
            [
              t('Ứng viên', 'Candidate'),
              <button type="button" className="link" onClick={() => d.open('candidate', c.id)}>
                {c.name}
              </button>,
            ],
            [
              tr('Position'),
              j.id ? (
                <button type="button" className="link" onClick={() => d.open('job', j.id)}>
                  {[j.title, j.client].filter(Boolean).join(', ')}
                </button>
              ) : null,
            ],
            [tr('Valid until'), o.expires && fullDate(o.expires)],
            [tr('Start date'), o.start && fullDate(o.start)],
            [tr('Contract type'), o.contract],
            [t('Người trình', 'Submitted by'), o.author || j.owner],
          ].filter(([, value]) => value),
        ]}
      />
      <DecisionBar
        approveLabel={tr(d.access.has('ceo')?'Approve offer':'Send to CEO')} reason={d.access.has('ceo')?'required':null} reasonLabel={tr('Reason')}
        approve={(reason) => decide('Approved',{reason,actor:d.access.identity})}
        rejectLabel={tr('Return for revision')}
        reject={(reason) => decide('Returned', { reason })}
      />
    </div>
  );
}
