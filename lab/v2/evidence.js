export const rubric = [
  ['Cơ bản', 'Làm tác vụ đơn giản theo hướng dẫn chi tiết', 'Viết hàm dùng collections'],
  ['Đang phát triển', 'Hoàn thành tác vụ quen thuộc với hỗ trợ', 'Xây API CRUD theo mẫu'],
  ['Thành thạo', 'Tự xử lý tác vụ tiêu chuẩn', 'Thiết kế module và xử lý transaction'],
  [
    'Nâng cao',
    'Giải quyết vấn đề phức tạp và hướng dẫn người khác',
    'Chẩn đoán lỗi đồng thời, tối ưu JVM',
  ],
  [
    'Chuyên gia',
    'Tạo chuẩn dùng được ở nhiều đội',
    'Thiết kế phương pháp xử lý sự cố JVM cho nhiều đội',
  ],
];
function monthsBefore(day, months) {
  const d = new Date(day + 'T00:00Z');
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months + 1, 0));
  last.setUTCDate(Math.min(last.getUTCDate(), d.getUTCDate()));
  return last.toISOString().slice(0, 10);
}
export function evidenceState(p, skill, level, today, rules = {}) {
  const e = p.skillEvidence?.[skill];
  const policy = rules.skillAges?.[skill] || {};
  const verified = e ? e.verifiedAt : p.assessed;
  const used = e?.use?.confirmed && e.use.level >= level && e.use.at <= today ? e.use.at : null;
  const at = [verified, used].filter(Boolean).sort().at(-1);
  if (
    !verified ||
    verified > today ||
    e?.level < level ||
    (policy.version && e?.version !== policy.version) ||
    e?.expires < today ||
    at < monthsBefore(today, policy.maxMonths ?? 24)
  )
    return 'reassess';
  return at < monthsBefore(today, policy.reviewMonths ?? 12) ? 'review' : 'current';
}
export function verifySkills(person, record, access, day) {
  if (!access.canAssess(person) || access.user?.person === person.id || !record.evidence?.trim())
    throw Error('Independent evidence required.');
  const allowed = access.user?.assessmentLimits;
  const changes = Object.entries(record.levels).filter(
    ([skill, level]) => level && level !== person.levels?.[skill],
  );
  if (allowed && changes.some(([skill, level]) => !(allowed[skill] >= level)))
    throw Error('Access denied.');
  // A review of one skill must not refresh the other skills on an imported profile.
  person.skillEvidence ??= Object.fromEntries(
    Object.entries(person.levels || {}).map(([skill, level]) => [
      skill,
      { level, verifiedAt: person.assessed, version: 1 },
    ]),
  );
  for (const [skill, level] of changes) {
    person.skillEvidence[skill] = {
      level,
      verifiedAt: day,
      assessor: access.identity,
      version: 1,
      reference: record.evidence,
    };
  }
}
