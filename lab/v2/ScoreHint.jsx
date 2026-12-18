import React, { useId, useRef } from 'react';

export function ScoreHint({ t }) {
  const id = useId(),
    ref = useRef(null);
  function open(e) {
    const tip = ref.current;
    const rect = e.currentTarget.getBoundingClientRect();
    tip.showPopover?.();
    tip.style.left =
      Math.max(8, Math.min(rect.left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top =
      (rect.bottom + tip.offsetHeight + 12 > window.innerHeight
        ? Math.max(8, rect.top - tip.offsetHeight - 6)
        : rect.bottom + 6) + 'px';
  }
  const close = () => ref.current?.hidePopover?.();
  return (
    <span className="scoreWrap">
      <button
        type="button"
        className="scoreHint"
        aria-label={t('Cách tính điểm', 'Scoring')}
        aria-describedby={id}
        onClick={open}
        onFocus={open}
        onMouseEnter={open}
        onMouseLeave={close}
        onBlur={close}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && ref.current?.matches(':popover-open')) {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
      >
        ?
      </button>
      <span ref={ref} id={id} role="tooltip" popover="auto" className="scoreFormula">
        {t(
          'Kỹ năng 40%, kinh nghiệm 20%, cấp bậc 15%, ngày bắt đầu 15%, kỹ năng ưu tiên 10%. Bỏ tiêu chí không yêu cầu và quy đổi phần còn lại về 100. Dữ liệu chưa xác minh không được cộng điểm.',
          'Skills 40%, experience 20%, seniority 15%, availability 15%, preferred skills 10%. Unrequested criteria are excluded and remaining weights normalized. Unknowns earn no points.',
        )}
      </span>
    </span>
  );
}
