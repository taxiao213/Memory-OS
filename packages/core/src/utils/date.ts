/**
 * Format date to YYYY-MM-DD
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toISOString().split('T')[0];
}

/**
 * Get year from date string
 */
export function getYear(date: string): string {
  return date.split('-')[0];
}

/**
 * Get month from date string
 */
export function getMonth(date: string): string {
  return date.split('-')[1];
}

/**
 * Get day from date string
 */
export function getDay(date: string): string {
  return date.split('-')[2];
}

/**
 * Get month name
 */
export function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1];
}

/**
 * Get days in month
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Get first day of month (0 = Sunday, 6 = Saturday)
 */
export function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

/**
 * Check if date is today
 */
export function isToday(date: string): boolean {
  const today = formatDate(new Date());
  return date === today;
}

/**
 * Get date range for current week
 */
export function getCurrentWeek(): { start: string; end: string } {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  
  return {
    start: formatDate(startOfWeek),
    end: formatDate(endOfWeek),
  };
}

/**
 * Get date range for current month
 */
export function getCurrentMonth(): { start: string; end: string } {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  
  return {
    start: formatDate(startOfMonth),
    end: formatDate(endOfMonth),
  };
}
