import { titleCase } from '../utils/format.js';

export function StatusBadge({ status }) {
  return <span className={`badge status-${status?.toLowerCase()}`}>{titleCase(status)}</span>;
}

export function AccessLevelBadge({ level }) {
  return <span className={`badge level-${level?.toLowerCase()}`}>{level}</span>;
}
