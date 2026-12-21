import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { criteria, defaultMatching, matchingError, matchingRules, totalWeight } from './matchingRules.js';

export function MatchingRules({ d }) {
  const { lang } = useLanguage();
  const t = (vi, en) => lang === 'vi' ? vi : en;
  const saved = matchingRules(d.db);
  const [values, set] = useState(saved);
  if (!d.access.can('settings')) return null;

  const labels = {
    ready: t('Đáp ứng ngay từ', 'Ready from'),
    potential: t('Tiềm năng từ', 'Potential from'),
    required: t('Kỹ năng bắt buộc', 'Required skills'),
    experience: t('Kinh nghiệm', 'Experience'),
    projects: t('Dự án tương tự', 'Similar projects'),
    domain: t('Lĩnh vực', 'Domain'),
    grade: t('Cấp bậc', 'Grade'),
    preferred: t('Kỹ năng ưu tiên', 'Preferred skills'),
    recency: t('Độ gần đây', 'Recency'),
  };
  const errors = {
    range: t('Nhập số nguyên từ 0 đến 100 ở mỗi ô.', 'Enter a whole number from 0 to 100 in each field.'),
    threshold: t('Ngưỡng đáp ứng ngay phải cao hơn ngưỡng tiềm năng.', 'Ready must be higher than potential.'),
    total: t('Tổng trọng số phải bằng 100%.', 'Weights must total 100%.'),
  };
  const error = matchingError(values);
  const dirty = Object.keys(defaultMatching).some(key => values[key] !== saved[key]);
  const field = key => (
    <label key={key}>
      {labels[key]} (%)
      <input type="number" name={key} min="0" max="100" step="1" required
        value={values[key]}
        onChange={e => set({ ...values, [key]: e.target.value === '' ? '' : Number(e.target.value) })} />
    </label>
  );
  return (
    <section className="flow review approvalRules">
      <h2>{t('Đánh giá nhân sự nội bộ', 'Internal matching')}</h2>
      <form onSubmit={e => {
        e.preventDefault();
        if (dirty && !error) d.write(
          t('Đã lưu quy tắc đánh giá nhân sự', 'Matching rules saved'),
          db => { db.matchingRules = { ...values }; },
          () => {},
        );
      }}>
        <h3>{t('Ngưỡng phân nhóm', 'Score thresholds')}</h3>
        <div className="workpair">{field('ready')}{field('potential')}</div>
        {error !== 'threshold' && error !== 'range' && (
          <small>{t('Dưới ', 'Below ')}{values.potential}%
            {t(' là chưa đáp ứng. Người đạt điểm nhưng vướng lịch cần được xem xét riêng.',
              ' falls below the minimum. Scheduling conflicts require a separate review.')}</small>
        )}
        <div className="radarLine">
          <h3>{t('Trọng số tiêu chí', 'Criteria weights')}</h3>
          <strong aria-live="polite">{t('Tổng ', 'Total ')}{totalWeight(values)} / 100%</strong>
        </div>
        <div className="workpair">{criteria.map(field)}</div>
        {error && <p role="alert" className="radarRisk">{errors[error]}</p>}
        <div className="radarLine">
          <button type="submit" className="primary" disabled={!dirty || !!error}>
            {t('Lưu quy tắc đánh giá', 'Save matching rules')}
          </button>
          <button type="button" onClick={() => set(defaultMatching)}>
            {t('Khôi phục mặc định', 'Restore defaults')}
          </button>
          {dirty && <button type="button" onClick={() => set(saved)}>{t('Hủy thay đổi', 'Discard changes')}</button>}
        </div>
      </form>
    </section>
  );
}
