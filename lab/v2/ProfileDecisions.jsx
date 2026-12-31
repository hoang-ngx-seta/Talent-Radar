import React from 'react';
import { Action, Field } from './Planning.jsx';
import { date } from './seatDates.js';
import { defaults, profileCommand, unanswered } from './profilePolicy.js';
import { useLanguage } from './i18n.js';

function Decision({ d, id, action, label, children }) {
  const { lang } = useLanguage();
  return (
    <Action
      label={label}
      run={(v) => d.write(label, (db) => profileCommand(db, d.access, { ...v, id, action }))}
    >
      {children}
      <Field name="note" label={label + (lang === 'vi' ? ' — Lý do' : ' — Reason')} />
    </Action>
  );
}

export function Retention({ d }) {
  const { lang } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const policy = { ...defaults, ...d.db.profilePolicy };
  const labels = {
    pending: t('Chờ đồng ý (ngày)', 'Pending consent (days)'),
    months: t('Thời hạn lưu (tháng)', 'Retention (months)'),
    light: t('Nhẹ (tháng)', 'Minor (months)'),
    medium: t('Trung bình (tháng)', 'Moderate (months)'),
    severe: t('Nghiêm trọng (tháng)', 'Severe (months)'),
  };
  if (d.live || !d.access.can('settings')) return null;
  return (
    <details>
      <summary>
        {t(
          'Thời hạn lưu, Blacklist và duyệt xóa hồ sơ',
          'Retention, blacklist and deletion reviews',
        )}
      </summary>
      <Action
        label={t('Lưu thời hạn', 'Save time limits')}
        run={(v) =>
          d.write('Retention policy', (db) => {
            db.profilePolicy = Object.fromEntries(
              Object.keys(defaults).map((k) => [k, Number(v[k])]),
            );
          })
        }
      >
        {Object.keys(labels).map((k) => (
          <Field
            key={k}
            name={k}
            type="number"
            min={1}
            max={3650}
            label={labels[k]}
            defaultValue={policy[k]}
          />
        ))}
      </Action>
      <p>
        {t(
          'Duyệt sẽ ẩn hồ sơ và chuyển sang hàng chờ xóa. Dữ liệu gốc vẫn được lưu.',
          'Approval hides the record and queues it for deletion. The underlying record is retained.',
        )}
      </p>
      {d.db.deletionQueue?.map((row) => (
        <details key={row.id}>
          <summary>
            {row.id} — {row.by} — {row.reason}
          </summary>
          <Decision d={d} id={row.id} action="approveDeletion" label={t('Duyệt', 'Approve')} />
          {row.by && (
            <Decision d={d} id={row.id} action="denyDeletion" label={t('Từ chối', 'Reject')} />
          )}
        </details>
      ))}
    </details>
  );
}

export function ProfileDecisions({ d, c }) {
  const { lang } = useLanguage();
  if (d.live || !d.manage) return null;
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const history = (c.profileHistory || []).filter(e => e.action === 'contacted' || e.action === 'firstContact');
  const outcome = value => value === 'no response' ? t('Chưa phản hồi', 'No response')
    : value === 'responded' ? t('Đã phản hồi', 'Responded') : value;
  const p = c.profileRequest,
    b = c.blacklist;
  const rec = d.access.has('recruiter'),
    tam = d.access.has('ta_manager');
  const level = (
    <label>
      {t('Mức độ', 'Severity')}
      <select name="value" defaultValue={p?.value || b?.level || 'light'}>
        <option value="light">{t('Nhẹ', 'Minor')}</option>
        <option value="medium">{t('Trung bình', 'Moderate')}</option>
        <option value="severe">{t('Nghiêm trọng', 'Severe')}</option>
      </select>
    </label>
  );
  const decision = (action, label, children) => (
    <Decision d={d} id={c.id} action={action} label={label}>
      {children}
    </Decision>
  );
  return (
    <>
      {d.access.field('contact') === 2 && !c.pool && (c.firstContact || c.createdBy) && (
        <p>{t('Trạng thái hồ sơ', 'Profile status')} · {c.firstContact ? t('Đang liên hệ', 'Active') : t('Mới', 'New')}</p>
      )}
      {d.access.field('contact') === 2 && !b && !c.suspended && c.consent === 'Granted' && c.rights?.contact && (
        c.firstContact ? <p>{t('Đã liên hệ lần đầu', 'First contacted')} · {new Date(c.firstContact.at).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US')}</p>
          : rec && <details>
            <summary>{t('Ghi nhận liên hệ lần đầu', 'Record first contact')}</summary>
            {decision('firstContact', t('Lưu liên hệ', 'Save contact'),
              <Field name="value" label={t('Kênh liên hệ', 'Contact channel')} />)}
          </details>
      )}
    <details>
      <summary>
        {t('Liên hệ, nguồn ứng viên, Blacklist và yêu cầu xóa', 'Contact, sourcing, blacklist and deletion')}
      </summary>
      <p>
        {t('Người nhập', 'Created by')} {c.createdBy || '—'} — {t('Phụ trách', 'Owner')} {c.owner}
      </p>
      {b && (
        <p>
          Blacklist — {b.level} —{' '}
          {b.until <= date() ? t('Chờ TAM rà soát', 'TAM review due') : b.until}
        </p>
      )}
      {p && (
        <p>
          {p.action} — {p.by} — {p.value} — {p.note} — {p.evidence}
        </p>
      )}
      {c.followUp && (
        <p>
          Future Pool — {c.followUp.day} — {c.followUp.owner} —{' '}
          {c.followUp.paused ? t('Tạm dừng liên hệ', 'Contact paused') :
            c.followUp.done ? outcome(c.followUp.done.evidence) : c.followUp.reason}
        </p>
      )}
      {history.length > 0 && (
        <details>
          <summary>{t('Lịch sử liên hệ', 'Contact history')} ({history.length})</summary>
          {[...history].reverse().map((e, i) => (
            <p key={i}>
              {new Date(e.at).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US')} · {e.by} · {e.value}
              {e.evidence && ' · ' + outcome(e.evidence)} — {e.note}
            </p>
          ))}
        </details>
      )}
      {rec && c.rights?.contact && c.consent === 'Granted' && !b && !c.suspended &&
        c.followUp?.done && !c.followUp.paused && unanswered(c) >= 3 &&
        c.followUp.owner === (d.access.user?.name || 'Linh Pham') &&
        decision('pauseContact', t('Tạm dừng liên hệ', 'Pause contact'),
          <p>{t('Ứng viên chưa phản hồi sau ít nhất 3 lần liên hệ.', 'No response after at least three attempts.')}</p>)}
      {rec &&
        c.consent === 'Granted' && c.rights?.contact &&
        !b &&
        !c.suspended &&
        (c.followUp && !c.followUp.done
          ? decision(
              'contacted',
              t('Xác nhận đã liên hệ', 'Confirm contact'),
              <>
                <Field name="value" label={t('Kênh liên hệ', 'Contact channel')} />
                <label>
                  {t('Kết quả liên hệ', 'Contact outcome')}
                  <select name="evidence" required defaultValue="">
                    <option value="">{t('Chọn kết quả', 'Choose outcome')}</option>
                    {['responded', 'no response'].map(k => <option key={k} value={k}>{outcome(k)}</option>)}
                  </select>
                </label>
              </>,
            )
          : decision(
              'follow',
              c.followUp?.paused ? t('Tiếp tục và đặt lịch', 'Resume and schedule') : t('Hẹn liên hệ lại', 'Schedule follow-up'),
              <Field
                type="date"
                min={date()}
                max={c.retainUntil}
                name="value"
                label={t('Ngày liên hệ', 'Contact date')}
              />,
            ))}
      {p && tam && (
        <>
          {decision(
            'approve',
            t('Duyệt đề nghị', 'Approve request'),
            p.action === 'blacklist' ? level : null,
          )}
          {decision('reject', t('Từ chối đề nghị', 'Reject request'))}
        </>
      )}
      {!p && rec && (
        <>
          {decision(
            'finder',
            t('Đề nghị sửa nguồn', 'Correct sourcing credit'),
            <Field name="value" label={t('Người tìm ứng viên', 'Sourced by')} />,
          )}
          {b
            ? decision('remove', t('Đề nghị gỡ', 'Request removal'))
            : decision(
                'blacklist',
                t('Đề nghị Blacklist', 'Request blacklist'),
                <>
                  {level}
                  <Field name="evidence" label={t('Bằng chứng', 'Evidence')} />
                </>,
              )}
        </>
      )}
      {tam && !p && b?.until <= date() && (
        <>
          {decision('lift', t('Gỡ Blacklist', 'Remove from blacklist'))}
          {decision('extend', t('Gia hạn', 'Extend'), level)}
        </>
      )}
      {rec &&
        c.suspended &&
        !b &&
        decision(
          'restore',
          t('Ứng viên vẫn quan tâm, khôi phục đơn', 'Confirm interest and restore application'),
        )}
      {c.erasureReview && (
        <p>
          {t('Đề nghị xóa', 'Deletion request')} — {c.erasureReview.status} —{' '}
          {c.erasureReview.decision?.note}
        </p>
      )}
      {rec &&
        c.erasureReview?.status !== 'pending' &&
        decision('delete', t('Đề nghị xóa hồ sơ', 'Request deletion'))}
    </details>
    </>
  );
}

import { eligibleRounds, creditRound, roundDays } from './roundCredit.js';
import { decisionOwner } from './projectScope.js';

export function RoundCredit({ d, c }) {
  const { lang } = useLanguage();
  const j = d.jobs.find((x) => x.id === c.job);
  if (!j || !['Screening', 'Interview'].includes(c.stage)) return null;
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const choices = d.manage ? eligibleRounds(d.db, c, j) : [];
  const credits = Object.values(c.roundCredits || {});
  if (!choices.length && !credits.length) return null;
  const form = (item, action, label) => (
    <Action
      label={label}
      run={(v) =>
        d.write(label, (db) =>
          creditRound(db, d.access, {
            id: c.id,
            source: item.source,
            round: item.round,
            day: item.day,
            action,
            note: v.note,
            evidence: v.evidence,
          }),
        )
      }
    >
      {item.customer && (
        <Field
          name="evidence"
          label={t('Bằng chứng khách hàng đồng ý', 'Customer approval evidence')}
        />
      )}
      <Field name="note" label={label + ' — ' + item.round} />
    </Action>
  );
  return (
    <details>
      <summary>{t('Công nhận kết quả từng vòng', 'Recognize previous interview results')}</summary>
      {choices
        .filter((x) => !c.roundCredits?.[x.round])
        .map((x, i) => (
          <div key={i}>
            <p>
              {x.round} — {x.day}
            </p>
            {form(x, 'propose', t('Đề nghị công nhận', 'Propose recognition'))}
          </div>
        ))}
      {credits.map((x) => (
        <div key={x.round}>
          <p>
            {x.round} — {x.day} — {x.action} — {x.note} {x.evidence}
          </p>
          {x.action === 'propose' && decisionOwner(j) === d.access.identity && (
            <>
              {form(x, 'approve', t('Công nhận', 'Recognize'))}
              {form(x, 'reject', t('Phỏng vấn lại', 'Interview again'))}
            </>
          )}
        </div>
      ))}
    </details>
  );
}

export function RoundSettings({ d }) {
  const { lang } = useLanguage();
  return (
    <details>
      <summary>
        {lang === 'vi' ? 'Hiệu lực kết quả phỏng vấn (ngày)' : 'Interview validity (days)'}
      </summary>
      <Action
        label={lang === 'vi' ? 'Lưu hiệu lực' : 'Save validity'}
        run={(v) =>
          d.write('Round validity', (db) => {
            db.roundDays = Object.fromEntries(Object.keys(roundDays).map((k) => [k, Number(v[k])]));
          })
        }
      >
        {Object.entries(roundDays).map(([key, n]) => (
          <Field
            key={key}
            name={key}
            type="number"
            min={1}
            max={3650}
            label={key}
            defaultValue={d.db.roundDays?.[key] ?? n}
          />
        ))}
      </Action>
    </details>
  );
}

import { reminderRules } from './reminders.js';

export function ReminderSettings({ d }) {
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  return (
    <details>
      <summary>{vi ? 'Lịch nhắc và kênh thông báo' : 'Reminders and channels'}</summary>
      <p>
        {vi
          ? 'Bản demo chỉ lưu cấu hình. Teams và email chưa kết nối.'
          : 'Demo settings only. Teams and email are disconnected.'}
      </p>
      <Action
        label={vi ? 'Lưu lịch nhắc' : 'Save reminders'}
        run={(v) =>
          d.write('Reminder rules', (db) => {
            const notifications = {};
            for (const k of Object.keys(reminderRules)) {
              const offsets = [+v[k + 0], +v[k + 1]];
              if (
                offsets.some((n) => !Number.isInteger(n) || n < 0 || n > 3650) ||
                (['feedback', 'follow'].includes(k)
                  ? offsets[0] >= offsets[1]
                  : offsets[0] <= offsets[1])
              )
                throw Error(vi ? 'Kiểm tra thứ tự hai mốc nhắc.' : 'Check the reminder order.');
              notifications[k] = { offsets, teams: v[k + 'teams'], email: v[k + 'email'] };
            }
            db.rules = { ...db.rules, notifications };
          })
        }
      >
        {Object.entries(reminderRules).map(([k, rule]) => {
          const saved = d.db.rules?.notifications?.[k];
          return (
            <fieldset key={k}>
              <legend>{rule.label[vi ? 0 : 1]}</legend>
              <div className="workpair">
                {(saved?.offsets || rule.offsets).map((n, i) => (
                  <Field
                    name={k + i}
                    key={i}
                    type="number"
                    label={(vi ? 'Mốc ' : 'Reminder ') + (i + 1)}
                    defaultValue={n}
                    min={0}
                    max={3650}
                  />
                ))}
              </div>
              {['teams', 'email'].map((channel) => (
                <label key={channel}>
                  {channel === 'teams' ? 'Teams' : 'Email'}
                  <select name={k + channel} defaultValue={saved?.[channel] || 'off'}>
                    <option value="off">{vi ? 'Tắt' : 'Off'}</option>
                    <option value="immediate">{vi ? 'Gửi ngay' : 'Immediate'}</option>
                    <option value="digest">{vi ? 'Tổng hợp' : 'Digest'}</option>
                  </select>
                </label>
              ))}
            </fieldset>
          );
        })}
      </Action>
    </details>
  );
}
