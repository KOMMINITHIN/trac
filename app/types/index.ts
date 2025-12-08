export interface Habit {
  id: string;
  name: string;
  goal: number; // Monthly goal (times per month)
  createdAt: string;
}

export interface DayCompletion {
  [habitId: string]: boolean;
}

export interface MonthData {
  year: number;
  month: number; // 0-11
  habits: Habit[];
  completions: { [day: number]: DayCompletion }; // day: 1-31
}

export interface HabitTrackerData {
  currentYear: number;
  currentMonth: number;
  months: { [key: string]: MonthData }; // key: "YYYY-MM"
}

export const getMonthKey = (year: number, month: number): string => {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
};

export const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month + 1, 0).getDate();
};

export const getFirstDayOfMonth = (year: number, month: number): number => {
  return new Date(year, month, 1).getDay();
};

export const getWeekNumber = (year: number, month: number, day: number): number => {
  const firstDay = getFirstDayOfMonth(year, month);
  return Math.ceil((day + firstDay) / 7);
};

export const getWeeksInMonth = (year: number, month: number): number => {
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  return Math.ceil((daysInMonth + firstDay) / 7);
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_NAMES_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
