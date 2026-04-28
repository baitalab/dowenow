function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const normalized =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
      ? value.replace(' ', 'T') + 'Z'
      : value;

  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function pad(value) {
  return String(value).padStart(2, '0');
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isYesterday(date, now) {
  const previous = new Date(now);
  previous.setDate(now.getDate() - 1);
  return isSameDay(date, previous);
}

function getWeekStart(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const offset = day === 0 ? 6 : day - 1;
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - offset);
  return copy;
}

function isSameWeek(a, b) {
  return getWeekStart(a).getTime() === getWeekStart(b).getTime();
}

function getWeekdayLabel(date, locale = 'zh-CN') {
  const weekdayMap = {
    'zh-CN': ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
    'zh-TW': ['週日', '週一', '週二', '週三', '週四', '週五', '週六'],
    ja: ['日', '月', '火', '水', '木', '金', '土'],
  };
  const labels = weekdayMap[locale] || weekdayMap['zh-CN'];
  const label = labels[date.getDay()] || weekdayMap['zh-CN'][date.getDay()];
  return locale === 'ja' ? `${label}曜` : label;
}

export function formatMessageTimestamp(value, language = 'zh-CN') {
  const date = toDate(value);
  if (!date) return '';

  const now = new Date();
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  if (isSameDay(date, now)) {
    return time;
  }

  if (isYesterday(date, now)) {
    return `${language === 'zh-TW' ? '昨天' : language === 'ja' ? '昨日' : language === 'en' ? 'Yesterday' : '昨天'} ${time}`;
  }

  if (date.getFullYear() === now.getFullYear() && isSameWeek(date, now)) {
    return `${getWeekdayLabel(date, language)} ${time}`;
  }

  if (date.getFullYear() === now.getFullYear()) {
    if (language === 'en') {
      return `${date.getMonth() + 1}/${date.getDate()} ${time}`;
    }
    if (language === 'ja') {
      return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
    }
    return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
  }

  if (language === 'en') {
    return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()} ${time}`;
  }
  if (language === 'ja') {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
}

export function shouldShowTimestamp(previousValue, currentValue) {
  const current = toDate(currentValue);
  if (!current) return false;
  const previous = toDate(previousValue);
  if (!previous) return true;

  const gap = current.getTime() - previous.getTime();
  return gap >= 5 * 60 * 1000 || !isSameDay(previous, current);
}
