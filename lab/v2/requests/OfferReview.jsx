import React from 'react';
import { useLanguage } from '../i18n.js';
import { offerDecision } from '../model.js';
import { offerNeedsCEO, offerReview, offerRoute, permittedCeiling } from '../candidateFlow.js';
import { policyFor, hasFinancialPolicy, hasOverhead } from '../poPolicy.js';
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
  const j = d.db.jobs.find((x) => x.id === c.job) || {},
    o = offerReview(d.db, j, c),
    limit = terms(j, c.seat).high,
    policy = j.policySnapshot || policyFor(d.db,j),
    overhead = hasOverhead(policy) ? policy.overhead : NaN,
    cost = ((o.requestedHigh || o.salary) * (100 + overhead)) / 100 + (o.charges?.allowance || 0),
    rate = (Number(j.monthly) * (j.requiredPct ?? 100)) / 100 || null,
    margin = o.margin,
    baseline = limit ? offerRoute(d.db,j,limit,limit,0,{},c.seat) : null,
    floor = hasFinancialPolicy(policy) ? policy.targetGM : null,
    approvedCost = limit && hasOverhead(policy) ? Math.round((limit * (100 + overhead)) / 100) : null;
  const escalate = !d.access.has('ceo') &&
    o.exception;
  const decide = (state, v = {}) =>
    d.write(
      [state === 'Approved' ? (escalate ? 'Send to CEO' : 'Offer approved') : 'Offer returned for revision', c.name],
      (n) =>
        offerDecision(
          n,
          c.id,
          state,
          { ...v, actor: d.access.identity, version: o.version },
          d.access.has('ceo') ? 'CEO' : 'CPO',
        ),
      () => {},
    );
  return (
    <div className="decPane">
      <h2>{c.name + ' · Offer'}</h2>
      <p>{t('Chi phí, GM và DM được tính theo trần thương lượng.', 'Costs, GM and DM use the negotiation ceiling.')}</p>
      {o.route === 'blocked' && <p role="alert">{t('Kiểm tra chính sách GM, DM và dữ liệu chi phí trước khi trình lại.', 'Check the margin policy and costs before resubmitting.')}</p>}
      {j.status === 'Unbudgeted' && <p className="finWarning">{t('Yêu cầu ngoài ngân sách cần CEO duyệt.', 'Unbudgeted requests require CEO approval.')}</p>}
      {d.access.has('cpo') && o.route!=='blocked' && j.status !== 'Unbudgeted' &&
        <p>{t('Trần theo điều kiện tài chính','Financial ceiling')} · {usd(permittedCeiling(d.db,j,c))}</p>}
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
          [
            t('Biên trực tiếp (DM)', 'Direct margin (DM)'),
            <Margin value={baseline?.dm ?? null} floor={policy.targetDM} locale={locale} />,
            !hasOverhead(policy) ? t('Thiếu tỷ lệ chi phí', 'Missing overhead rate') :
              o.status==='budget' ? t('Không áp dụng','Not applicable') : <Margin value={o.dm ?? null} floor={policy.targetDM} locale={locale} />,
          ],
          [
            t('Trần thương lượng', 'Negotiation ceiling'),
            usd(limit),
            usd(o.requestedHigh || o.salary),
          ],
          [
            t('Biên lợi nhuận gộp (GM)', 'Gross margin (GM)'),
            <Margin
              value={baseline?.margin ?? null}
              floor={floor}
              locale={locale}
            />,
            floor == null ? t('Thiếu chính sách', 'Policy missing') : margin == null ? (
              o.status==='budget'?t('Không áp dụng','Not applicable'):t('Chưa có giá bán', 'No client rate')
            ) : (
              <Margin value={margin} floor={floor} locale={locale} />
            ),
          ],
          ...Object.entries(o.charges || {})
            .filter(([, amount]) => amount > 0)
            .map(([key, amount]) => [
              {
                allowance: t('Phụ cấp tháng', 'Monthly allowance'),
                earlyStart: t('Thưởng đi làm sớm', 'Early start'),
                relocation: t('Di chuyển', 'Relocation'),
                referral: t('Giới thiệu', 'Referral'),
                agency: t('Phí tuyển dụng', 'Agency'),
              }[key],
              usd(j.chargeLimits?.[key] || 0),
              usd(amount),
            ]),
          ...(o.bonus ? [[t('Thưởng ký hợp đồng', 'Signing bonus'), usd(j.bonusLimit || 0), usd(o.bonus)]] : []),
          [t('Chi phí / tháng', 'Cost / month'), usd(approvedCost), usd(Number.isFinite(cost) ? Math.round(cost) : null)],
          [t('Giá bán cho khách / tháng', 'Client rate / month'), usd(rate), usd(rate)],
          [
            t('Doanh thu trừ chi phí định kỳ / tháng', 'Monthly revenue less recurring costs'),
            usd(rate && approvedCost ? rate - approvedCost : null),
            usd(rate && Number.isFinite(cost) ? Math.round(rate - cost) : null),
          ],
          ...[
            [
              t('Lý do duyệt lại', 'Why it is back'),
              o.recheck === 'rate' &&
                t(
                  'Giá bán cho khách đã đổi sau khi offer được duyệt',
                  'The client rate changed after this offer was approved',
                ),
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
            [t('Người trình', 'Submitted by'), o.author ? tr(o.author) : j.owner],
          ].filter(([, value]) => value),
        ]}
      />
      <DecisionBar
        approveDisabled={o.route === 'blocked'}
        approveLabel={tr(escalate ? 'Send to CEO' : 'Approve offer')}
        reason={d.access.has('ceo') || o.status === 'explain' ? 'required' : null}
        reasonLabel={tr('Reason')}
        approve={(reason) => decide('Approved', { reason, actor: d.access.identity })}
        rejectLabel={tr('Return for revision')}
        reject={(reason) => decide('Returned', { reason })}
      />
    </div>
  );
}
