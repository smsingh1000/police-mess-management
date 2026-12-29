export function getLocalDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMonthStartStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function getCurrentTimeHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function isPastDate(dateStr) {
  return dateStr < getLocalDateStr(0);
}

export function isTodayDate(dateStr) {
  return dateStr === getLocalDateStr(0);
}

export function isMealLockedForMember(dateStr, mealType, morningCutoff = '09:00', eveningCutoff = '17:00') {
  const today = getLocalDateStr(0);
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  const now = getCurrentTimeHHMM();
  if (mealType === 'morning') return now >= morningCutoff;
  if (mealType === 'evening') return now >= eveningCutoff;
  return false;
}

export function formatDateHindi(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}
