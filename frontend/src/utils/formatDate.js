export function getDateParts(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return { month: '---', day: '--', weekday: '', time: '', full: 'Date unavailable', short: 'TBD' };
  }

  return {
    month: date.toLocaleString(undefined, { month: 'short' }).toUpperCase(),
    day: date.toLocaleString(undefined, { day: '2-digit' }),
    weekday: date.toLocaleString(undefined, { weekday: 'short' }),
    year: date.getFullYear(),
    time: date.toLocaleString(undefined, { hour: '2-digit', minute: '2-digit' }),
    full: date.toLocaleString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    short: date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    shortWithTime: date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function getRelativeTimeLabel(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffMs <= 0) return 'Ended';
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 30) return `In ${diffDays} days`;
  const diffMonths = Math.round(diffDays / 30);
  return `In ${diffMonths} mo`;
}
