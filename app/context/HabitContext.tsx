'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Habit,
  HabitTrackerData,
  MonthData,
  getMonthKey,
  getDaysInMonth,
} from '../types';

interface HabitContextType {
  data: HabitTrackerData | null;
  currentMonthData: MonthData | null;
  isLoading: boolean;
  // Month navigation
  setMonth: (year: number, month: number) => void;
  // Habit management
  addHabit: (name: string, goal?: number) => void;
  deleteHabit: (habitId: string) => void;
  renameHabit: (habitId: string, newName: string) => void;
  updateHabitGoal: (habitId: string, goal: number) => void;
  // Completion tracking
  toggleCompletion: (day: number, habitId: string) => void;
  getCompletionStatus: (day: number, habitId: string) => boolean;
  // Stats
  getHabitProgress: (habitId: string) => { completed: number; goal: number; percentage: number };
  getGlobalProgress: () => { completed: number; total: number; percentage: number };
  getDayProgress: (day: number) => { completed: number; total: number; percentage: number };
  getWeekProgress: (weekNumber: number) => { completed: number; total: number; percentage: number };
  // Backup/Restore
  exportData: () => string;
  importData: (jsonString: string) => boolean;
  resetMonth: () => void;
}

const HabitContext = createContext<HabitContextType | null>(null);

const STORAGE_KEY = 'habit-tracker-data';

const getDefaultData = (): HabitTrackerData => {
  const now = new Date();
  return {
    currentYear: now.getFullYear(),
    currentMonth: now.getMonth(),
    months: {},
  };
};

const createMonthData = (year: number, month: number, habits: Habit[] = []): MonthData => {
  return {
    year,
    month,
    habits: habits.map(h => ({ ...h })),
    completions: {},
  };
};

export const HabitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<HabitTrackerData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setData(parsed);
      } catch {
        setData(getDefaultData());
      }
    } else {
      setData(getDefaultData());
    }
    setIsLoading(false);
  }, []);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    if (data && !isLoading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data, isLoading]);

  const currentMonthData: MonthData | null = data
    ? data.months[getMonthKey(data.currentYear, data.currentMonth)] || null
    : null;

  const ensureMonthExists = useCallback((year: number, month: number) => {
    const key = getMonthKey(year, month);
    setData(prev => {
      if (!prev) return prev;
      if (prev.months[key]) return prev;
      
      // Try to copy habits from previous month
      const prevMonthKey = getMonthKey(
        month === 0 ? year - 1 : year,
        month === 0 ? 11 : month - 1
      );
      const prevMonthData = prev.months[prevMonthKey];
      
      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: createMonthData(year, month, prevMonthData?.habits || []),
        },
      };
    });
  }, []);

  const setMonth = useCallback((year: number, month: number) => {
    ensureMonthExists(year, month);
    setData(prev => prev ? { ...prev, currentYear: year, currentMonth: month } : prev);
  }, [ensureMonthExists]);

  const addHabit = useCallback((name: string, goal: number = 30) => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);
    const newHabit: Habit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name,
      goal,
      createdAt: new Date().toISOString(),
    };

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key] || createMonthData(prev.currentYear, prev.currentMonth);
      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            habits: [...monthData.habits, newHabit],
          },
        },
      };
    });
  }, [data]);

  const deleteHabit = useCallback((habitId: string) => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key];
      if (!monthData) return prev;

      const newCompletions = { ...monthData.completions };
      Object.keys(newCompletions).forEach(day => {
        const dayCompletions = { ...newCompletions[parseInt(day)] };
        delete dayCompletions[habitId];
        newCompletions[parseInt(day)] = dayCompletions;
      });

      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            habits: monthData.habits.filter(h => h.id !== habitId),
            completions: newCompletions,
          },
        },
      };
    });
  }, [data]);

  const renameHabit = useCallback((habitId: string, newName: string) => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key];
      if (!monthData) return prev;

      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            habits: monthData.habits.map(h =>
              h.id === habitId ? { ...h, name: newName } : h
            ),
          },
        },
      };
    });
  }, [data]);

  const updateHabitGoal = useCallback((habitId: string, goal: number) => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key];
      if (!monthData) return prev;

      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            habits: monthData.habits.map(h =>
              h.id === habitId ? { ...h, goal } : h
            ),
          },
        },
      };
    });
  }, [data]);

  const toggleCompletion = useCallback((day: number, habitId: string) => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key] || createMonthData(prev.currentYear, prev.currentMonth);
      const dayCompletions = monthData.completions[day] || {};
      const currentStatus = dayCompletions[habitId] || false;

      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            completions: {
              ...monthData.completions,
              [day]: {
                ...dayCompletions,
                [habitId]: !currentStatus,
              },
            },
          },
        },
      };
    });
  }, [data]);

  const getCompletionStatus = useCallback((day: number, habitId: string): boolean => {
    if (!currentMonthData) return false;
    return currentMonthData.completions[day]?.[habitId] || false;
  }, [currentMonthData]);

  const getHabitProgress = useCallback((habitId: string): { completed: number; goal: number; percentage: number } => {
    if (!currentMonthData || !data) {
      return { completed: 0, goal: 0, percentage: 0 };
    }

    const habit = currentMonthData.habits.find(h => h.id === habitId);
    if (!habit) return { completed: 0, goal: 0, percentage: 0 };

    const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
    let completed = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      if (currentMonthData.completions[day]?.[habitId]) {
        completed++;
      }
    }

    const percentage = habit.goal > 0 ? Math.round((completed / habit.goal) * 100) : 0;
    return { completed, goal: habit.goal, percentage: Math.min(percentage, 100) };
  }, [currentMonthData, data]);

  const getGlobalProgress = useCallback((): { completed: number; total: number; percentage: number } => {
    if (!currentMonthData || !data) {
      return { completed: 0, total: 0, percentage: 0 };
    }

    let totalGoals = 0;
    let totalCompleted = 0;

    currentMonthData.habits.forEach(habit => {
      totalGoals += habit.goal;
      const progress = getHabitProgress(habit.id);
      totalCompleted += progress.completed;
    });

    const percentage = totalGoals > 0 ? Math.round((totalCompleted / totalGoals) * 100) : 0;
    return { completed: totalCompleted, total: totalGoals, percentage: Math.min(percentage, 100) };
  }, [currentMonthData, data, getHabitProgress]);

  const getDayProgress = useCallback((day: number): { completed: number; total: number; percentage: number } => {
    if (!currentMonthData) {
      return { completed: 0, total: 0, percentage: 0 };
    }

    const total = currentMonthData.habits.length;
    let completed = 0;

    currentMonthData.habits.forEach(habit => {
      if (currentMonthData.completions[day]?.[habit.id]) {
        completed++;
      }
    });

    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percentage };
  }, [currentMonthData]);

  const getWeekProgress = useCallback((weekNumber: number): { completed: number; total: number; percentage: number } => {
    if (!currentMonthData || !data) {
      return { completed: 0, total: 0, percentage: 0 };
    }

    const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
    const firstDay = new Date(data.currentYear, data.currentMonth, 1).getDay();
    
    // Calculate start and end days for this week
    const weekStartDay = (weekNumber - 1) * 7 - firstDay + 1;
    const weekEndDay = weekStartDay + 6;

    let totalPossible = 0;
    let completed = 0;

    for (let day = Math.max(1, weekStartDay); day <= Math.min(daysInMonth, weekEndDay); day++) {
      currentMonthData.habits.forEach(habit => {
        totalPossible++;
        if (currentMonthData.completions[day]?.[habit.id]) {
          completed++;
        }
      });
    }

    const percentage = totalPossible > 0 ? Math.round((completed / totalPossible) * 100) : 0;
    return { completed, total: totalPossible, percentage };
  }, [currentMonthData, data]);

  const exportData = useCallback((): string => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importData = useCallback((jsonString: string): boolean => {
    try {
      const imported = JSON.parse(jsonString);
      if (imported && typeof imported === 'object') {
        setData(imported);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const resetMonth = useCallback(() => {
    if (!data) return;
    const key = getMonthKey(data.currentYear, data.currentMonth);

    setData(prev => {
      if (!prev) return prev;
      const monthData = prev.months[key];
      if (!monthData) return prev;

      return {
        ...prev,
        months: {
          ...prev.months,
          [key]: {
            ...monthData,
            completions: {},
          },
        },
      };
    });
  }, [data]);

  return (
    <HabitContext.Provider
      value={{
        data,
        currentMonthData,
        isLoading,
        setMonth,
        addHabit,
        deleteHabit,
        renameHabit,
        updateHabitGoal,
        toggleCompletion,
        getCompletionStatus,
        getHabitProgress,
        getGlobalProgress,
        getDayProgress,
        getWeekProgress,
        exportData,
        importData,
        resetMonth,
      }}
    >
      {children}
    </HabitContext.Provider>
  );
};

export const useHabits = (): HabitContextType => {
  const context = useContext(HabitContext);
  if (!context) {
    throw new Error('useHabits must be used within a HabitProvider');
  }
  return context;
};
