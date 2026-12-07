/**
 * Ngày ghi nhật ký (rác thải, giặt nội bộ, đồng phục): không ở tương lai, lùi tối đa 7 ngày (Postgres kiểm lại).
 * Chuỗi `yyyy-mm-dd` so sánh theo từ điển; chỉ làm phép tính ngày, không tiền/số lượng.
 */
export function earliestLogDate(today: string): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  return d.toISOString().slice(0, 10);
}

export function isLogDateValid(date: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today && date >= earliestLogDate(today);
}
