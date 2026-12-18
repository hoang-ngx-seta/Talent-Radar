import mark from './logo-mark.svg';

export function Logo({ className = '' }) {
  return (
    <span className={`talentRadar ${className}`}>
      <img src={mark} alt="" width="36" height="36" />
      <span>
        Talent <b>Radar</b>
      </span>
    </span>
  );
}
