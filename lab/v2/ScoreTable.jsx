import React from 'react';
import './scoreTable.css';

export function scoreRows(fit,t) {
  const labels = {
    required: t('Kỹ năng bắt buộc', 'Required skills'),
    experience: t('Kinh nghiệm', 'Experience'),
    projects: t('Dự án tương tự', 'Similar projects'),
    domain: t('Lĩnh vực', 'Domain'),
    grade: t('Cấp bậc', 'Grade'),
    preferred: t('Kỹ năng ưu tiên', 'Preferred skills'),
    recency: t('Lần dùng gần nhất', 'Last used'),
    availability: t('Ngày sẵn sàng', 'Availability'),
  };
  const format = n => Number(n.toFixed(1));
  function evidence(row) {
    if (row.key === 'grade' && fit.requiredGrade)
      return (fit.grade || '—') + ' / ' + fit.requiredGrade;
    if (row.key === 'grade' || row.key === 'availability' || row.key === 'domain')
      return row.fraction ? t('Đạt', 'Met') : t('Chưa đạt hoặc thiếu dữ liệu', 'Unmet or unknown');
    if (row.count) return row.met + '/' + row.count + t(' đạt', ' met');
    if (row.key === 'required' || row.key === 'preferred') {
      const skills = fit[row.key];
      if (skills?.length) return skills.map(x => x.skill + ' ' + (x.level ?? '—') + '/' + x.requiredLevel).join(' · ');
    }
    return format(row.fraction * 100) + '%';
  }
  return (fit.breakdown||[]).map(row=>({...row,label:labels[row.key],result:evidence(row),points:format(row.points),weight:format(row.weight)}));
}
export function ScoreTable({ fit, t }) {
  if (!fit.breakdown?.length) return <p>{t('Chưa có tiêu chí tính điểm', 'No scoring criteria')}</p>;
  return <div className="scoreBreakdown">
    <table aria-label={t('Điểm theo tiêu chí', 'Points by criterion')}>
      <thead><tr>
        <th scope="col">{t('Tiêu chí', 'Criterion')}</th>
        <th scope="col">{t('Kết quả', 'Result')}</th>
        <th scope="col">{t('Điểm', 'Points')}</th>
      </tr></thead>
      <tbody>{scoreRows(fit,t).map(row => <tr key={row.key}>
        <th scope="row">{row.label}</th>
        <td>{row.result}</td>
        <td><strong>{row.points}</strong> / {row.weight}</td>
      </tr>)}</tbody>
    </table>
    {(fit.required?.length > 0 || fit.requiredGrade) && <small>{t('Cấp độ hiện tại / yêu cầu', 'Current level / requirement')}</small>}
  </div>;
}
