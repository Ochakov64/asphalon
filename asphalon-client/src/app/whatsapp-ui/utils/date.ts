import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export const dateHandler = (date: string | number | Date): string => {
  const now = dayjs();
  const momentDate = dayjs(date);
  const diffMinutes = now.diff(momentDate, 'minute');
  const diffHours = now.diff(momentDate, 'hour');
  const diffDays = now.diff(momentDate, 'day');

  if (diffMinutes < 1) {
    return 'Now';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} min`;
  }
  if (diffHours < 24) {
    return momentDate.format('HH:mm');
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  if (diffDays < 7) {
    return momentDate.format('dddd');
  }
  return momentDate.format('DD/MM/YYYY');
};
