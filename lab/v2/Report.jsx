import { dayCapacity, holdsFor } from './capacity.js';
import React, { useState, useRef, useEffect } from 'react';
import { Download, ArrowUpRight } from 'lucide-react';
import { useLanguage } from './i18n.js';
import { date, gap, matchedSkills, loadOn, stages } from './model.js';
import { roleList, users as directoryUsers } from './access.js';
import { days } from './insights.js';
import { alerts, openJob, defaultTargets, identity, roster, current } from './recruiting.js';
import {
  archive,
  month,
  period,
  events,
  forecast,
  projections,
  sum,
  percent,
  fee,
  funnel,
  difficulty,
  completed,
} from './bi.js';
import './bi.css';

const uniq = (a) => [...new Set(a.filter(Boolean))];
const display = (n, s = '') => (n == null ? '—' : n + s);
const pct = (n) => display(n, '%');
const rate = (a, b) => pct(percent(a, b));
const group = (rows, key) => uniq(rows.map(key)).map((k) => [k, rows.filter((r) => key(r) === k)]);
function useWords() {
  const { lang, tr, locale, event } = useLanguage();
  return { t: (vi, en) => (lang === 'vi' ? vi : en), tr, locale, event };
}
export function workbook(sheets) {
  const xml = (s) =>
    String(s ?? '')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  return (
    '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    sheets
      .map(
        ([title, head, rows], i) =>
          '<Worksheet ss:Name="' +
          (i + 1) +
          ' ' +
          xml(title.slice(0, 26).replace(/[\\/?*:\[\]]/g, ' ')) +
          '"><Table>' +
          [head, ...rows]
            .map(
              (row) =>
                '<Row>' +
                row
                  .map(
                    (v) =>
                      '<Cell><Data ss:Type="' +
                      (typeof v === 'number' ? 'Number' : 'String') +
                      '">' +
                      xml(v) +
                      '</Data></Cell>',
                  )
                  .join('') +
                '</Row>',
            )
            .join('') +
          '</Table></Worksheet>',
      )
      .join('') +
    '</Workbook>'
  );
}
function Export({ sheets }) {
  const { t } = useWords();
  function download() {
    const url = URL.createObjectURL(
      new Blob([workbook(sheets)], { type: 'application/vnd.ms-excel' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SETA-' + date() + '.xml';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  return (
    <button type="button" onClick={download}>
      <Download size={15} />
      {t('Xuất Excel', 'Export Excel')}
    </button>
  );
}
function Grid({ sheet, select, note, children }) {
  const { t } = useWords(),
    [title, head, rows] = sheet;
  return (
    <section className="panel">
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {children}
      <div className="biScroll">
        <table>
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((v, k) => (
                  <td key={k}>
                    {!k && select ? (
                      <button onClick={() => select(i)}>
                        {v}
                        <ArrowUpRight size={13} />
                      </button>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p>{t('Không có dữ liệu trong phạm vi này.', 'No data in this scope.')}</p>}
    </section>
  );
}
function Detail({ d, detail, close }) {
  const { t, tr } = useWords(),
    dialog = useRef();
  useEffect(() => {
    dialog.current.showModal?.();
  }, []);
  const [title, rows] = detail;
  const job = (c) => d.jobBy(c.job);
  const sheet = [
    title,
    [
      tr('Candidate'),
      tr('Position'),
      tr('Source'),
      tr('Stage'),
      t('Ngày nộp', 'Applied'),
      tr('Interview'),
      tr('Offer'),
      t('Phản hồi', 'Response'),
      t('Nhận việc', 'Onboarded'),
    ],
    rows.map((c) => [
      c.name,
      job(c)?.title,
      tr(c.source || '—'),
      tr(c.stage),
      c.applied,
      c.history?.find((h) => h.stage === 'Interview')?.at || '—',
      c.offer?.sent || '—',
      tr(c.offer?.state || '—'),
      completed(c) || '—',
    ]),
  ];
  return (
    <dialog ref={dialog} aria-label={title} onCancel={close} className="biDialog">
      <div className="biTools">
        <strong>
          {rows.length} {t('hồ sơ', 'applications')}
        </strong>
        <Export sheets={[sheet]} />
        <button onClick={close}>{tr('Close')}</button>
      </div>
      <Grid
        sheet={sheet}
        note={t(
          'Hồ sơ cũ có mã BI là dữ liệu mô phỏng. Chọn tên ứng viên để mở hồ sơ hiện tại.',
          'Archived records with BI codes are simulated. Select a candidate’s name to open their current application.',
        )}
        select={(i) => {
          const c = rows[i];
          if (c.archive) {
            dialog.current.querySelector('output').textContent = [
              c.name,
              ...c.history.map((h) => tr(h.stage) + ' ' + h.at),
              tr(c.offer?.state || ''),
              tr(c.stage) + ' ' + c.since,
            ].join(' → ');
          } else {
            close();
            d.open('candidate', c.id);
          }
        }}
      />
      <output aria-live="polite" />
    </dialog>
  );
}
function Bars({ title, values, select }) {
  const { t } = useWords();
  return (
    <section className="panel">
      <h2>{title}</h2>
      {!values.length && <p>{t('Chưa có dữ liệu', 'No records')}</p>}
      {values.map(([label, n, text], i) => (
        <button key={i} className="biStage biWide" onClick={() => select(i)}>
          <span>{label}</span>
          <i>
            <em style={{ width: Math.min(n, 100) + '%' }} />
          </i>
          <b>{text}</b>
        </button>
      ))}
    </section>
  );
}
function Special({ d }) {
  const { t, tr, event, locale } = useWords();
  if (d.member) {
    const me = d.people.find((p) => p.id === d.access.person);
    if (!me || !d.allowed('skills')) return <p>{tr('No workforce access for this account.')}</p>;
    const openings = (d.allowed('mobility') ? d.access.openings || [] : [])
      .filter(
        (j) =>
          openJob(j) &&
          gap(j) >= 1 &&
          (!j.plans?.vi || ['PUBLIC', 'INTERNAL'].includes(j.plans.vi.visibility)),
      )
      .map((j) => ({ j, have: matchedSkills(me, j) }))
      .sort((a, b) => b.have.length / b.j.skills.length - a.have.length / a.j.skills.length);
    const skills = [
      tr('My skills'),
      [tr('Skills'), t('Cấp độ', 'Level'), t('Vị trí cần kỹ năng', 'Relevant roles')],
      me.skills.map((s) => [
        s,
        me.levels?.[s] ?? '—',
        openings.filter(({ j }) => j.skills.includes(s)).length,
      ]),
    ];
    const matches = [
      tr('Eligible openings'),
      [
        tr('Position'),
        tr('Project'),
        t('Đáp ứng', 'Matched'),
        t('Cần bổ sung hoặc xác minh', 'Missing or unverified'),
      ],
      openings.map(({ j, have }) => [
        j.title,
        j.client,
        rate(have.length, j.skills.length),
        j.skills.filter((s) => !have.includes(s)).join(', ') || '—',
      ]),
    ];
    return (
      <div className="bi">
        <div className="biTools">
          <strong>{me.name}</strong>
          <Export sheets={[skills, matches]} />
        </div>
        <div className="biPair">
          <Bars
            title={t('Mức phù hợp theo vị trí', 'Match by position')}
            values={openings.map(({ j, have }) => [
              j.title,
              percent(have.length, j.skills.length) || 0,
              rate(have.length, j.skills.length),
            ])}
            select={(i) => d.nav('mobility', { q: openings[i].j.title })}
          />
          <Grid sheet={skills} select={() => d.nav('skills')} />
        </div>
        {d.allowed('mobility') && (
          <Grid sheet={matches} select={(i) => d.nav('mobility', { q: openings[i].j.title })} />
        )}
      </div>
    );
  }
  const users = directoryUsers(d.db),
    roles = roleList(d.db);
  const audit = [
    t('Hoạt động gần đây', 'Recent activity'),
    [tr('Date'), tr('Role'), t('Thao tác', 'Action')],
    d.db.log.map((l) => [
      l.timestamp ? new Date(l.timestamp).toLocaleString(locale) : l.time,
      tr(l.role),
      event(l.msg),
    ]),
  ];
  const changes = [
    t('Lịch sử thay đổi quyền', 'Permission changes'),
    [tr('Date'), t('Người sửa', 'Edited by'), t('Đối tượng', 'Subject'), t('Lý do', 'Reason')],
    (d.db.accessHistory || []).map((l) => [
      new Date(l.at).toLocaleString(locale),
      tr(l.actor),
      l.subject,
      l.reason || '—',
    ]),
  ];
  const grants = [
    t('Phân quyền', 'Access control'),
    [tr('Role'), t('Tài khoản đang bật', 'Enabled accounts'), t('Số quyền', 'Permissions')],
    roles.map((r) => [
      tr(r.name),
      users.filter((u) => !u.disabled && u.roles.includes(r.id)).length,
      r.permissions.length,
    ]),
  ];
  const checks = [
    t('Chất lượng dữ liệu', 'Data quality'),
    [t('Kiểm tra', 'Check'), t('Số bản ghi', 'Records')],
    [
      [
        t('Thiếu người phụ trách', 'Unassigned roles'),
        d.jobs.filter((j) => openJob(j) && !j.owner).length,
      ],
      [
        t('Thiếu hạn tuyển', 'Missing deadlines'),
        d.jobs.filter((j) => openJob(j) && !j.due).length,
      ],
      [
        t('Chờ đồng ý xử lý hồ sơ', 'Consent pending'),
        d.candidates.filter((c) => c.consent === 'Pending').length,
      ],
      [t('Tài khoản đã khóa', 'Disabled accounts'), users.filter((u) => u.disabled).length],
    ],
  ];
  return (
    <div className="bi">
      <div className="biTools">
        <strong>{t('Quản trị hệ thống', 'System administration')}</strong>
        <Export sheets={[checks, grants, audit, changes]} />
      </div>
      <div className="biPair">
        <Grid sheet={checks} />
        <Grid sheet={grants} select={() => d.nav('settings')} />
      </div>
      <div className="biPair">
        <Bars
          title={t('Hoạt động theo tài khoản hoặc vai trò', 'Activity by account or role')}
          values={group(audit[2], (r) => r[1]).map(([k, a]) => [
            k,
            percent(a.length, audit[2].length),
            a.length,
          ])}
          select={() => d.nav('settings')}
        />
        <Grid sheet={audit} />
      </div>
      <Grid sheet={changes} />
    </div>
  );
}
export function Report({ d, benchmark }) {
  if (d.member || (d.role === 'Super Admin' && d.admin)) return <Special d={d} />;
  return <Hiring d={d} benchmark={benchmark} />;
}
function Hiring({ d, benchmark }) {
  const { t, tr, locale } = useWords();
  const [metric, chooseMetric] = useState(0),
    [offset, setMonth] = useState(0),
    [filters, set] = useState({}),
    [demo, simulate] = useState(true),
    [detail, show] = useState(null),
    [span, zoom] = useState(12),
    [issueType, chooseIssue] = useState('');
  const manager = d.role === 'TA Manager',
    exec = ['CPO', 'CEO'].includes(d.role),
    money = exec && d.access.field('rate') && d.access.field('margin'),
    costs = manager || exec || d.rec;
  const labels = [
    t('Đã nhận việc', 'Onboarded'),
    t('CV mới', 'New CVs'),
    t('Thư mời đã gửi', 'Offers sent'),
    t('Tỷ lệ đồng ý nhận việc', 'Offer acceptance'),
    t('Thời gian tuyển trung bình (ngày)', 'Average days to hire'),
  ];
  const { range, previous, year, last } = period(offset),
    key = month(offset);
  const dimensions = [
    ['project', tr('Project')],
    ['dept', tr('Department')],
    ['title', tr('Position')],
    ['grade', t('Cấp bậc', 'Level')],
    ...(!d.rec ? [['owner', tr('Recruiter')]] : []),
  ];
  const catalog = d.jobs.map((j) => ({
    ...j,
    project: j.project || j.client,
    dept:
      d.db.organization?.[j.client]?.department ||
      j.department ||
      j.plans?.vi?.department ||
      (demo && /^j\d$/.test(j.id)
        ? ['j1', 'j7'].includes(j.id)
          ? 'Product'
          : 'Engineering'
        : 'N/A'),
    grade:
      j.grade ||
      j.plans?.vi?.seniority ||
      (demo && /^j\d$/.test(j.id)
        ? [
            'Senior',
            'Middle',
            'Middle',
            'Senior',
            'Junior',
            'Lead',
            'Senior',
            'Middle',
            'Lead',
            'Senior',
          ][+j.id[1]]
        : 'N/A'),
  }));
  const scope = catalog.filter((j) =>
    dimensions.every(([k]) => k === 'owner' || !filters[k] || j[k] === filters[k]),
  );
  const jobs = scope.filter((j) => !filters.owner || j.owner === filters.owner);
  const byId = new Map(scope.map((j) => [j.id, j]));
  const ownerFilter = d.rec ? identity(d) : filters.owner;
  const personal = (c) => !ownerFilter || (c.owner || byId.get(c.job)?.owner) === ownerFilter;
  const live = d.candidates.filter((c) => c.stage !== 'Pool' && byId.has(c.job) && personal(c));
  const rows = [...live, ...(demo ? archive(scope).filter(personal) : [])];
  const now = events(rows, range),
    prev = events(rows, previous),
    yoy = events(rows, year);
  const series = Array.from({ length: span }, (_, i) => {
    const m = i + 1 - span + Math.min(0, offset + span - 1);
    return [month(m), events(rows, period(m).range)];
  });
  const max = Math.max(1, ...series.map(([, e]) => e.values[metric] || 0));
  const flow = funnel(now.apps),
    names = [
      tr('Applications'),
      tr('Screening'),
      tr('Interview'),
      tr('Offer'),
      t('Đồng ý', 'Accepted'),
      labels[0],
    ];
  const team = d.rec
    ? [identity(d)]
    : filters.owner
      ? [filters.owner]
      : manager && (!d.access.user || ['all', 'default'].includes(d.access.user.scope))
        ? roster(d.db)
        : uniq(jobs.map((j) => j.owner));
  const targets = (name) => ({ ...defaultTargets, ...d.db.targets?.[key]?.[name] });
  const goal =
    (manager || d.rec) &&
    !Object.entries(filters).some(([k, v]) => k !== 'owner' && v) &&
    team.length
      ? ['onboarded', 'applications', 'offers', 'acceptance', 'time'].map((k, i) =>
          Math.round(sum(team, (n) => targets(n)[k]) / (i >= 3 ? team.length : 1)),
        )
      : [];
  const future = offset === 0 ? projections(jobs, rows, last) : null;
  const risk = jobs
    .filter(openJob)
    .map((j) => forecast(j, rows))
    .sort(
      (a, b) =>
        (a.chance ?? 101) - (b.chance ?? 101) || String(a.j.due).localeCompare(String(b.j.due)),
    );
  const issues = alerts(d).filter((a) => jobs.some((j) => j.id === a.job));
  const blocked = new Set(issues.map((i) => i.job));
  const selectedIssue = issues.some((i) => i.label === issueType) ? issueType : '';
  const issueRows = selectedIssue ? issues.filter((i) => i.label === selectedIssue) : issues;
  const issueSheet = (list) => [
    t('Cảnh báo cần xử lý', 'Alerts to resolve'),
    [
      tr('Candidate') + ' / ' + tr('Position'),
      tr('Project'),
      t('Nguyên nhân', 'Reason'),
      tr('Recruiter'),
    ],
    list.map((a) => [
      a.name,
      byId.get(a.job)?.project,
      tr(a.label),
      tr(byId.get(a.job)?.owner || '—'),
    ]),
  ];
  const reason = ({ j, active, need, chance }) => {
    if (j.due && j.due < date()) return t('Đã quá hạn', 'Overdue');
    if (!active.length) return t('Chưa có ứng viên đang xử lý', 'No active candidates');
    if (active.length < need)
      return (
        t('Thiếu ít nhất ', 'Need at least ') +
        (need - active.length) +
        t(' ứng viên nữa', ' more candidates')
      );
    if (!j.due) return t('Chưa có hạn tuyển', 'No deadline');
    if (chance == null) return t('Chưa đủ dữ liệu để dự báo', 'Not enough history');
    const alert = issues.find((i) => i.job === j.id);
    return alert
      ? tr(alert.label)
      : chance < 50
        ? t('Ít ứng viên kịp nhận việc theo lịch sử', 'Low historical on-time conversion')
        : '—';
  };

  const approved = jobs.filter((j) => j.gate === 'Approved');
  const gapCount = sum(approved, gap);
  const plan = [
    t('Vị trí còn thiếu người', 'Open positions'),
    [
      tr('Position'),
      tr('Project'),
      tr('Due date'),
      t('Đã có người / Đã duyệt', 'Staffed / Approved'),
      t('Còn thiếu', 'Open seats'),
      t('CV đang xử lý', 'Active CVs'),
      t('Khả năng đủ người đúng hạn', 'Chance of filling on time'),
      t('Điểm cần chú ý', 'Risk factor'),
      tr('Recruiter'),
      ...(money
        ? [t('Doanh thu còn trống (USD/tháng)', 'Unfilled USD/mo'), tr('Gross margin')]
        : []),
    ],
    risk.map(({ j, need, active, chance }) => [
      j.title,
      j.project,
      j.due || '—',
      j.filled + ' / ' + j.qty,
      need,
      active.length,
      pct(chance),
      reason({ j, need, active, chance }),
      tr(j.owner || '—'),
      ...(money
        ? [
            j.monthly > 0 ? Math.round(j.monthly * gap(j)) : '—',
            j.visibleMargin != null
              ? pct(Math.round(j.visibleMargin))
              : demo && /^j[0-589]$/.test(j.id) && j.budget > 0 && j.monthly > 0
                ? '≈ ' + pct(Math.round(100 * (1 - (1.2 * j.budget) / j.monthly)))
                : '—',
          ]
        : []),
    ]),
  ];
  const delta = (n, b) => (n == null || b == null ? '—' : (n > b ? '+' : '') + (n - b));
  const stats = [
    t('Chỉ số tuyển dụng', 'Recruitment metrics'),
    [
      t('Chỉ số', 'Metric'),
      key,
      previous[0].slice(0, 7),
      year[0].slice(0, 7),
      tr('Targets'),
      t('Hoàn thành', 'Attainment'),
    ],
    labels.map((l, i) => [
      l,
      now.values[i] ?? '—',
      prev.values[i] ?? '—',
      yoy.values[i] ?? '—',
      goal[i] ?? '—',
      goal[i] && now.values[i] != null
        ? i === 4
          ? rate(goal[i], now.values[i])
          : rate(now.values[i], goal[i])
        : '—',
    ]),
  ];
  const sources = group(now.apps, (c) => c.source || 'N/A');
  const sourceSheet = [
    t('Hiệu quả nguồn tuyển', 'Source performance'),
    [
      tr('Source'),
      'CV',
      tr('Interview'),
      labels[0],
      t('Tỷ lệ hồ sơ dẫn tới nhận việc', 'CV to start'),
      ...(costs
        ? [
            t('Chi phí USD', 'Spend USD'),
            t('Phí agency USD', 'Agency fee USD'),
            t('USD / người được tuyển', 'Cost per hire (USD)'),
            t('USD / người nhận việc', 'USD / start'),
          ]
        : []),
    ],
    sources.map(([name, list]) => {
      const hires = list.filter((c) => c.stage === 'Hired').length,
        n = list.filter(completed).length,
        cost = sum(list, (c) => c.cost);
      return [
        tr(name),
        list.length,
        funnel(list)[2].length,
        n,
        rate(n, list.length),
        ...(costs
          ? [
              cost,
              sum(list, fee),
              hires ? Math.round(cost / hires) : '—',
              n ? Math.round(cost / n) : '—',
            ]
          : []),
      ];
    }),
  ];
  const people = team
    .map((name) => {
      const list = rows.filter((c) => (c.owner || byId.get(c.job)?.owner) === name),
        e = events(list, range),
        owned = risk.filter((r) => r.j.owner === name);
      return { name, e, owned, score: sum(e.onboard, (c) => difficulty(byId.get(c.job))) };
    })
    .sort((a, b) => b.score - a.score);
  const workload = [
    t('Phân công hiện tại', 'Current assignments'),
    [
      tr('Recruiter'),
      tr('Open roles'),
      tr('Roles at risk'),
      t('Vị trí không có cảnh báo', 'Roles without alerts'),
    ],
    people.map(({ name, owned }) => {
      const count = owned.filter((r) => blocked.has(r.j.id)).length;
      return [tr(name), owned.length, count, rate(owned.length - count, owned.length)];
    }),
  ];
  const rank = [
    t('Hiệu suất chuyên viên', 'Recruiter performance'),
    [
      tr('Recruiter'),
      t('Điểm', 'Score'),
      labels[0],
      tr('Targets'),
      t('Tỷ lệ hồ sơ dẫn tới nhận việc', 'CV to start'),
      labels[3],
    ],
    people.map(({ name, score, e }) => [
      tr(name),
      score,
      e.onboard.length,
      goal.length ? targets(name).onboarded : '—',
      rate(e.apps.filter(completed).length, e.apps.length),
      pct(e.values[3]),
    ]),
  ];
  const mature = funnel(
    rows.filter((c) => days(c.applied) >= 30 && ['Hired', 'Rejected'].includes(c.stage)),
  );
  const short = Math.max(0, (goal[0] || 0) - now.onboard.length - (future || 0));
  const needed = (i) =>
    mature[5].length ? Math.ceil((short * mature[i].length) / mature[5].length) : '—';
  const lost = group(
    now.apps.filter((c) => c.stage === 'Rejected'),
    (c) => c.tags?.[0] || c.rejectedAt || t('Chưa rõ', 'Unknown'),
  ).sort((a, b) => b[1].length - a[1].length);
  const reasonSheet = [
    t('Lý do dừng tuyển', 'Exit reasons'),
    [t('Lý do hoặc vòng dừng', 'Reason or last stage'), 'CV'],
    lost.map(([k, r]) => [tr(k), r.length]),
  ];
  const sla = issueSheet(issues);
  const trend = [
    t('Xu hướng', 'Trend'),
    [t('Tháng', 'Month'), ...labels],
    series.map(([m, e]) => [m, ...e.values]),
  ];
  const funnelSheet = [
    t('Chuyển đổi theo vòng', 'Stage conversion'),
    [tr('Stage'), 'CV', t('Qua vòng', 'Conversion'), t('Chờ TB (ngày)', 'Avg wait (days)')],
    flow.map((list, i) => {
      const waiting = list.filter((c) => current(c) && c.stage === stages[i] && c.since);
      return [
        names[i],
        list.length,
        i ? rate(list.length, flow[i - 1].length) : '—',
        waiting.length ? (sum(waiting, (c) => days(c.since)) / waiting.length).toFixed(1) : '—',
      ];
    }),
  ];
  const slowest = stages
    .slice(0, 4)
    .map((k) => {
      const list = now.apps.filter((c) => c.stage === k && c.since);
      return { list, k, wait: list.length ? sum(list, (c) => days(c.since)) / list.length : 0 };
    })
    .sort((a, b) => b.wait - a.wait)[0];
  const capacity = d.active.filter((j) => jobs.some((job) => job.id === j.id) && openJob(j));
  const bench = d.people.filter((p) =>
    d.live ? loadOn(p, date()) === 0 : dayCapacity(p, date(), holdsFor(d.jobs, p.id)).free === 100,
  );
  const staff = [
    t('Nguồn lực hiện tại', 'Current workforce'),
    [
      tr('Position'),
      tr('Project'),
      t('Có thể điều chuyển', 'Internal matches'),
      t('Còn thiếu sau điều chuyển', 'Remaining gap'),
      t('Kỹ năng chưa có trên bench', 'Skills absent from bench'),
    ],
    capacity.map((j) => [
      j.title,
      j.client,
      j.options.length,
      j.missing,
      j.skills.filter((s) => !bench.some((p) => matchedSkills(p, j).includes(s))).join(', ') || '—',
    ]),
  ];
  const allStaff = exec && d.allowed('allocation') && d.allowed('bench');
  const benchCost = d.access.field('salary')
    ? bench
        .map(
          (p) =>
            Number(p.salary || p.currentSalary) ||
            (demo && /^p[0-9]+$/.test(p.id) ? 1500 + (Number(p.id.slice(1)) % 5) * 200 : 0),
        )
        .filter((n) => n > 0)
    : [];
  const estimatedPay =
    demo && bench.some((p) => !p.salary && !p.currentSalary && /^p[0-9]+$/.test(p.id));
  const pool = [
    t('Toàn bộ phạm vi nhân sự', 'Workforce scope'),
    [
      t('Nhân sự', 'Headcount'),
      t('Trống 100% hôm nay', 'Fully free today'),
      t('Mức sử dụng', 'Utilization'),
      ...(d.access.field('salary')
        ? [
            estimatedPay
              ? t('Lương bench ước tính (USD/tháng)', 'Est. bench pay (USD/mo)')
              : t('Lương bench đã biết (USD/tháng)', 'Known bench pay (USD/mo)'),
          ]
        : []),
    ],
    [
      [
        d.people.length,
        bench.length,
        rate(
          sum(d.people, (p) => Math.min(100, loadOn(p, date()))),
          d.people.length * 100,
        ),
        ...(d.access.field('salary') ? [benchCost.length ? sum(benchCost, (n) => n) : '—'] : []),
      ],
    ],
  ];
  const risks = risk.filter((r) => r.chance != null && r.chance < 50);
  const priced = risks.filter((r) => r.j.monthly > 0);
  const projects = group(approved, (j) => j.project);
  const accounts = [
    t('Đáp ứng theo dự án', 'Project coverage'),
    [
      tr('Project'),
      tr('Approved seats'),
      tr('Filled seats'),
      t('Đáp ứng', 'Fulfillment'),
      t('Sắp đến hạn trong 14 ngày', 'Due within 14 days'),
      ...(money ? [t('Ngân sách tối đa USD/tháng', 'Budget ceiling USD/mo')] : []),
    ],
    projects.map(([name, list]) => {
      const total = sum(list, (j) => j.qty),
        filled = sum(list, (j) => j.filled);
      return [
        name,
        total,
        filled,
        rate(filled, total),
        sum(
          list.filter((j) => j.due && j.due >= date() && j.due <= date(14)),
          gap,
        ),
        ...(money
          ? [list.every((j) => j.budget > 0) ? sum(list, (j) => j.qty * j.budget) : '—']
          : []),
      ];
    }),
  ];
  const interviews = live.filter((c) => c.stage === 'Interview' && c.rating > 0);
  const quality = [
    t('Ứng viên đang phỏng vấn', 'Candidates in interview'),
    [tr('Position'), tr('Candidate'), t('Điểm đánh giá', 'Rating'), t('Ngày chờ', 'Days waiting')],
    interviews.map((c) => [byId.get(c.job).title, c.name, c.rating + '/5', days(c.since)]),
  ];
  const fields = [
    ...dimensions.map(([k, l]) => [l, filters[k] || tr('All')]),
    [t('Lịch sử mô phỏng', 'Simulated history'), demo ? t('Có', 'Yes') : t('Không', 'No')],
  ];
  const sheets = [
    [t('Bộ lọc', 'Filters'), [...range], fields],
    stats,
    trend,
    funnelSheet,
    plan,
    accounts,
    ...(d.hm ? [quality] : []),
    ...(allStaff ? [pool, staff] : []),
    ...(manager ? [workload, rank] : []),
    sourceSheet,
    reasonSheet,
    sla,
  ];
  const filled = sum(approved, (j) => j.filled),
    total = sum(approved, (j) => j.qty);

  const suffix = metric === 3 ? '%' : '';
  const variation = (base) =>
    delta(now.values[metric], base.values[metric]) +
    (metric === 3 && base.values[metric] != null && now.values[metric] != null
      ? t(' đpt', ' pp')
      : '');
  const filterProject = (name) =>
    set({ ...filters, project: filters.project === name ? '' : name });
  const coverageChart = (
    <section className="panel coverageChart">
      <h2>{accounts[0]}</h2>
      {total ? (
        <>
          <p>
            {t('Đã bố trí ', 'Staffed ')}
            <b>
              {filled}/{total}
            </b>{' '}
            {t('người', '')} ({rate(filled, total)}){t(', còn thiếu ', ', still needed ')}
            <b>{gapCount}</b>
            {t(' người', '')}
          </p>
          <small>
            {t(
              'Số liệu bao gồm nhân sự điều chuyển và ứng viên đã đồng ý nhận việc, dù chưa đến ngày bắt đầu.',
              'Includes internal transfers and confirmed hires, even before their start date.',
            )}
          </small>
          {accounts[2].map(([name, qty, count, ratio]) => (
            <button
              className="biStage biWide projectBar"
              key={name}
              aria-pressed={filters.project === name}
              onClick={() => filterProject(name)}
            >
              <span>{name}</span>
              <i>
                <em style={{ width: qty ? ratio : '0%' }} />
              </i>
              <b>
                {count}/{qty}
              </b>
              <small>{ratio}</small>
            </button>
          ))}
        </>
      ) : (
        <p>{t('Chưa có nhu cầu được duyệt.', 'No approved demand.')}</p>
      )}
    </section>
  );
  const slaChart = (
    <section className="panel slaChart">
      <h2>{t('Cảnh báo tuyển dụng', 'Recruitment alerts')}</h2>
      {risk.length ? (
        <>
          <p>
            {t('Có cảnh báo ở ', 'Alerts on ')}
            <b>
              {blocked.size}/{risk.length}
            </b>
            {t(' vị trí đang mở', ' open roles')} ({rate(blocked.size, risk.length)})
          </p>
          <div className="slaBar">
            <i style={{ width: rate(blocked.size, risk.length) }} />
          </div>
          {issues.length > 0 && (
            <small>
              {t(
                'Số cảnh báo theo nguyên nhân. Một vị trí có thể có nhiều cảnh báo.',
                'Alerts by reason. A position can have multiple alerts.',
              )}
            </small>
          )}
          {group(issues, (a) => a.label).map(([label, list]) => (
            <button
              className="biStage biWide"
              key={label}
              aria-pressed={selectedIssue === label}
              onClick={() => chooseIssue(selectedIssue === label ? '' : label)}
            >
              <span>{tr(label)}</span>
              <i>
                <em style={{ width: rate(list.length, issues.length) }} />
              </i>
              <b>{list.length}</b>
            </button>
          ))}
        </>
      ) : (
        <p>{tr('No open positions.')}</p>
      )}
    </section>
  );
  const focus = (i) =>
    show([labels[i], [now.onboard, now.apps, now.offers, now.responses, now.hires][i]]);
  const openJobAt = (j) => d.open('job', j.id);
  const pendingStarts = live.filter(
    (c) =>
      c.stage === 'Hired' &&
      c.onboarding?.status === 'Pending' &&
      c.onboarding.start &&
      c.onboarding.start <= last,
  );
  const status = (
    <>
      <div className="sectionLead">
        <h2>{t('Nhu cầu hiện tại', 'Current staffing')}</h2>
        <span>{new Date().toLocaleDateString(locale)}</span>
      </div>
      <div className="biPair">
        {coverageChart}
        {slaChart}
      </div>
      {selectedIssue && (
        <Grid
          sheet={issueSheet(issueRows)}
          select={(i) => d.nav(issueRows[i].page, issueRows[i].opts)}
        >
          <button className="link" onClick={() => chooseIssue('')}>
            {t('Bỏ lọc cảnh báo', 'Clear alert filter')}
          </button>
        </Grid>
      )}
      <Grid
        sheet={plan}
        select={(i) => openJobAt(risk[i].j)}
        note={
          (money && demo
            ? t(
                'Các khoản có dấu ≈ được ước tính bằng mức lương tối đa cộng thêm 20% chi phí. ',
                '≈ uses the salary ceiling plus 20% overhead. ',
              )
            : '') +
          t(
            'Dự báo chỉ tính hồ sơ đang xét tuyển. Chọn tên vị trí để xem yêu cầu.',
            'Forecast based on active applications. Select a position to review its details.',
          )
        }
      >
        <div className="biRisk">
          {money && (
            <p>
              {t('Doanh thu có nguy cơ mất (USD/tháng)', 'At risk USD/mo')}{' '}
              <b>
                {priced.length
                  ? sum(priced, (r) => r.need * r.j.monthly).toLocaleString()
                  : risks.length
                    ? '—'
                    : 0}
              </b>
            </p>
          )}
          {risks.length > 0 && (
            <p>
              {t('Có ', '')}
              {risks.length}
              {t(
                ' vị trí có xác suất bố trí đủ người dưới 50%. ',
                risks.length === 1
                  ? ' position has less than a 50% chance of being filled. '
                  : ' positions have less than a 50% chance of being filled. ',
              )}
              {money &&
                t(
                  'Doanh thu có nguy cơ mất chỉ tính trên các vị trí đã có giá bán trong nhóm này. ',
                  'Revenue at risk includes only positions in this group with a known rate. ',
                )}
              {risks.slice(0, 3).map(({ j }) => (
                <button key={j.id} onClick={() => openJobAt(j)}>
                  {j.title} ↗
                </button>
              ))}
            </p>
          )}
        </div>
      </Grid>
      {d.hm && <Grid sheet={quality} select={(i) => d.open('candidate', interviews[i].id)} />}
      {!selectedIssue && issues.length > 0 && (
        <details className="panel">
          <summary>
            {sla[0]} ({issues.length})
          </summary>
          <Grid sheet={sla} select={(i) => d.nav(issues[i].page, issues[i].opts)} />
        </details>
      )}
      {manager && (
        <details className="panel">
          <summary>{workload[0]}</summary>
          <Grid sheet={workload} select={(i) => set({ ...filters, owner: people[i].name })} />
        </details>
      )}
      {exec && <Grid sheet={accounts} select={(i) => filterProject(projects[i][0])} />}
      {allStaff && (
        <>
          <Grid
            sheet={pool}
            note={
              (estimatedPay
                ? t(
                    'Toàn hệ thống. Lương mẫu 1.500–2.300 USD/tháng. Số người đã tính ',
                    'All positions. Sample pay USD 1,500–2,300/month. Coverage ',
                  )
                : t(
                    'Toàn hệ thống. Số người có lương trên bench ',
                    'All positions. Known bench salaries ',
                  )) +
              benchCost.length +
              '/' +
              bench.length
            }
            select={() => d.nav('allocation')}
          />
          <Grid sheet={staff} select={(i) => openJobAt(capacity[i])} />
        </>
      )}
    </>
  );
  const compare =
    !Object.values(filters).some(Boolean) && benchmark ? benchmark(range, demo) : null;
  return (
    <div className="bi">
      <div className="biTools">
        {dimensions.map(([k, l]) => (
          <select
            key={k}
            aria-label={l}
            data-filter={k}
            value={filters[k] || ''}
            onChange={(e) => set({ ...filters, [k]: e.target.value })}
          >
            <option value="">{l}</option>
            {uniq(catalog.map((j) => j[k]))
              .sort()
              .map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
          </select>
        ))}
        <button
          onClick={() => {
            set({});
            setMonth(0);
            chooseIssue('');
          }}
        >
          {tr('Reset')}
        </button>
        <Export sheets={sheets} />
      </div>
      <div className="biMeta">
        <label>
          <input
            type="checkbox"
            checked={demo}
            onChange={(e) => {
              set({});
              simulate(e.target.checked);
            }}
          />
          {t(
            'Dùng dữ liệu mẫu để thử báo cáo và dự báo',
            'Include sample data in reports and forecasts',
          )}
        </label>
      </div>
      {status}
      <div className="sectionLead monthScope">
        <h2>{t('Kết quả tuyển dụng theo tháng', 'Monthly recruiting results')}</h2>
        <label>
          {t('Tháng', 'Month')}{' '}
          <select
            aria-label={t('Tháng phân tích', 'Analysis month')}
            value={offset}
            onChange={(e) => setMonth(+e.target.value)}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={-i}>
                {month(-i)}
              </option>
            ))}
          </select>
        </label>
        <span>
          {range.join(' – ')} {offset === 0 ? t('(so cùng số ngày)', '(matched days)') : ''}
        </span>
      </div>
      <div className="biPair">
        <section className="panel">
          <div className="biTools">
            <h2>{t('Xu hướng', 'Trend')}</h2>
            <select
              aria-label={t('Chỉ số xu hướng', 'Trend metric')}
              value={metric}
              onChange={(e) => chooseMetric(+e.target.value)}
            >
              {labels.map((l, i) => (
                <option key={l} value={i}>
                  {l}
                </option>
              ))}
            </select>
            <button onClick={() => zoom(span === 12 ? 6 : 12)}>
              {span === 12 ? 6 : 12} {t('tháng', 'months')}
            </button>
          </div>
          <div className="trendCaption">
            <button className="link" onClick={() => focus(metric)}>
              {key} <b>{display(now.values[metric], suffix)}</b>
              <ArrowUpRight size={14} />
            </button>
            <span>
              {t('So tháng trước', 'vs prior month')} {variation(prev)}
            </span>
            <span>
              {t('So cùng kỳ', 'vs year ago')} {variation(yoy)}
            </span>
          </div>
          <div className="biBars">
            {series.map(([m, e], i) => (
              <button
                key={m}
                title={m}
                aria-pressed={m === key}
                onClick={() => setMonth(i + 1 - span + Math.min(0, offset + span - 1))}
              >
                <strong>{display(e.values[metric], metric === 3 ? '%' : '')}</strong>
                <i style={{ height: Math.max(1, (135 * (e.values[metric] || 0)) / max) }} />
                <small>{m.slice(5)}</small>
              </button>
            ))}
          </div>
          {goal.length > 0 && (
            <p>
              {t('Mục tiêu', 'Target')} {goal[metric]}
              {suffix}{' '}
              <span>
                {t(' (hoàn thành ', ' (attainment ')}
                {stats[2][metric][5]})
              </span>
            </p>
          )}
          {metric === 0 && d.rec && compare != null && (
            <p>
              {t(
                'Trung bình mỗi chuyên viên toàn nhóm trong kỳ',
                'Team average per recruiter this period',
              )}{' '}
              — {compare} {t('người nhận việc', 'starts')}
            </p>
          )}
          {metric === 0 && offset === 0 && (
            <p>
              <b>
                {t('Dự kiến cuối tháng', 'Month-end forecast')}{' '}
                {future == null ? '—' : now.onboard.length + future}
                {goal.length ? ' / ' + goal[0] : ''}
              </b>
            </p>
          )}
          {metric === 0 && offset === 0 && pendingStarts.length > 0 && (
            <button
              className="link"
              onClick={() => show([t('Chờ nhận việc', 'Pending starts'), pendingStarts])}
            >
              {t('Đã tính số người chờ nhận việc', 'Included pending starts')} (
              {pendingStarts.length})
            </button>
          )}
          {metric === 0 && goal.length > 0 && offset === 0 && future != null && short > 0 && (
            <p>
              {t(
                'Để bù phần thiếu theo tỷ lệ lịch sử, cần khoảng ',
                'To close the gap at historical conversion rates, aim for ',
              )}
              {needed(0)} CV, {needed(2)} {tr('Interview')}, {needed(3)} offer.
            </p>
          )}
        </section>
        <section className="panel">
          <h2>{funnelSheet[0]}</h2>
          <p>
            {t(
              'Hồ sơ được nhóm theo tháng nộp CV. Độ dài mỗi thanh và tỷ lệ phần trăm đều tính theo số hồ sơ ở vòng trước.',
              'Grouped by application month. Bars and percentages compare with the previous stage.',
            )}
          </p>
          {flow.map((list, i) => (
            <button className="biStage" key={i} onClick={() => show([names[i], list])}>
              <span>{names[i]}</span>
              <i>
                <em
                  style={{
                    width: rate(list.length, (i ? flow[i - 1].length : flow[0].length) || 1),
                  }}
                />
              </i>
              <b>{list.length}</b>
              <small>{funnelSheet[2][i][2]}</small>
            </button>
          ))}
          {slowest.wait > 0 && (
            <button className="biFinding" onClick={() => show([tr(slowest.k), slowest.list])}>
              {t('Chờ lâu nhất ở vòng ', 'Longest wait in ')}
              {tr(slowest.k)} — {slowest.wait.toFixed(1)} {t('ngày trung bình', 'days on average')}{' '}
              <ArrowUpRight size={14} />
            </button>
          )}
        </section>
      </div>

      {manager && (
        <Grid
          sheet={rank}
          select={(i) => show([people[i].name, people[i].e.onboard])}
          note={t(
            'Mỗi người nhận việc được 1 điểm. Cộng 0,5 cho Senior, Lead, Expert hoặc Architect và 0,25 nếu cần ít nhất 3 kỹ năng.',
            'One point per start. Add 0.5 for Senior, Lead, Expert or Architect and 0.25 for at least three required skills.',
          )}
        />
      )}
      <details className="panel">
        <summary>
          {t('Nguồn tuyển, thời gian chờ và lý do dừng tuyển', 'Sources, wait times and exits')}
        </summary>
        <Grid
          sheet={sourceSheet}
          select={(i) => show([sourceSheet[2][i][0], sources[i][1]])}
          note={t(
            'Hồ sơ được nhóm theo tháng nộp CV. Tổng chi phí tìm ứng viên đã bao gồm phí dịch vụ tuyển dụng.',
            'By application month. Agency fees are included in source spend.',
          )}
        />
        <div className="biPair">
          <Grid sheet={funnelSheet} select={(i) => show([names[i], flow[i]])} />
          <Grid sheet={reasonSheet} select={(i) => show([reasonSheet[2][i][0], lost[i][1]])} />
        </div>
      </details>
      <details className="panel">
        <summary>{t('So sánh chi tiết và cách tính', 'Detailed comparisons and formulas')}</summary>
        <Grid sheet={stats} select={focus} />
        <Grid sheet={trend} select={(i) => show([series[i][0], series[i][1].onboard])} />
        <p>
          {t(
            'Mỗi hồ sơ chỉ tính một lần trong từng chỉ số. Tỷ lệ nhận offer = đồng ý / (đồng ý + từ chối) theo phản hồi cuối. Chênh lệch tỷ lệ tính theo điểm phần trăm. Thời gian tuyển trung bình từ ngày nộp đến ngày tuyển. Hoàn thành = thực tế / mục tiêu, đảo chiều cho số ngày.',
            'Each metric counts distinct applications. Acceptance = accepted / (accepted + declined), final responses only. Changes in rates use percentage points. Hiring time averages application to hire. Attainment = actual / target, reversed for days.',
          )}
        </p>
        <p>
          {t(
            'Tỷ lệ cảnh báo tính theo số vị trí đang mở có ít nhất một cảnh báo. Dự báo dùng hồ sơ đã đóng nộp từ 30 ngày trước, ưu tiên cùng vị trí, sau đó mở rộng trong bộ lọc. Cần 10 mẫu mỗi vòng. Tính xác suất từng CV nhận việc trong số ngày còn lại, giả định độc lập và giới hạn theo số chỗ. Dấu gạch ngang là thiếu dữ liệu.',
            'The alert rate counts open roles with at least one alert. Forecasts use closed applications at least 30 days old, first by job then within filters, minimum 10 per stage. Each applicant has an independent chance of starting within the remaining days, capped by open seats. A dash indicates insufficient data.',
          )}
        </p>
      </details>
      {detail && <Detail d={d} detail={detail} close={() => show(null)} />}
    </div>
  );
}
