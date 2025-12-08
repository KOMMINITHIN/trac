'use client';

import React, { useMemo, useState } from 'react';
import { useHabits } from '../context/HabitContext';
import { getDaysInMonth, getFirstDayOfMonth, MONTH_NAMES, DAY_NAMES_SHORT } from '../types';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

// Weekly Progress Modal Component
interface WeeklyProgressModalProps {
  week: {
    weekNum: number;
    completed: number;
    total: number;
    percentage: number;
    days: { day: number; dayName: string }[];
  };
  dailyBarsData: { day: number; completed: number; goal: number }[];
  habits: { id: string; name: string; goal: number }[];
  getCompletionStatus: (day: number, habitId: string) => boolean;
  onClose: () => void;
}

function WeeklyProgressModal({ week, dailyBarsData, habits, getCompletionStatus, onClose }: WeeklyProgressModalProps) {
  // Calculate daily breakdown for this week
  const weekDailyData = useMemo(() => {
    return week.days.map(d => {
      const dayData = dailyBarsData.find(dd => dd.day === d.day);
      return {
        day: d.day,
        dayName: d.dayName,
        completed: dayData?.completed || 0,
        goal: dayData?.goal || 0,
        percentage: dayData && dayData.goal > 0 
          ? Math.round((dayData.completed / dayData.goal) * 100) 
          : 0,
      };
    });
  }, [week.days, dailyBarsData]);

  // Calculate habit breakdown for this week
  const habitBreakdown = useMemo(() => {
    return habits.map(habit => {
      let completed = 0;
      week.days.forEach(d => {
        if (getCompletionStatus(d.day, habit.id)) {
          completed++;
        }
      });
      return {
        id: habit.id,
        name: habit.name,
        completed,
        total: week.days.length,
        percentage: week.days.length > 0 ? Math.round((completed / week.days.length) * 100) : 0,
      };
    }).sort((a, b) => b.percentage - a.percentage);
  }, [habits, week.days, getCompletionStatus]);

  // Chart data for daily breakdown
  const chartData = weekDailyData.map(d => ({
    name: `${d.dayName}\n${d.day}`,
    day: d.day,
    dayName: d.dayName,
    Completed: d.completed,
    Remaining: Math.max(0, d.goal - d.completed),
    percentage: d.percentage,
  }));

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#d9e2ec] px-4 sm:px-6 py-4 border-b border-[#b0b0b0] flex items-center justify-between sticky top-0 z-10">
          <div>
            <h2 className="text-lg font-bold text-[#2d3748]">Week {week.weekNum} Progress</h2>
            <p className="text-sm text-[#6b7280]">
              {week.days[0]?.dayName} {week.days[0]?.day} - {week.days[week.days.length - 1]?.dayName} {week.days[week.days.length - 1]?.day}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#2d3748] transition-colors"
            aria-label="Close modal"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-[#f0f9f0] border border-[#16a34a]/20 rounded-lg p-3 sm:p-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold text-[#16a34a]">{week.completed}</div>
              <div className="text-[10px] sm:text-xs text-[#6b7280] mt-1">Tasks Completed</div>
            </div>
            <div className="bg-[#fef3f2] border border-[#dc2626]/20 rounded-lg p-3 sm:p-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold text-[#dc2626]">{week.total - week.completed}</div>
              <div className="text-[10px] sm:text-xs text-[#6b7280] mt-1">Tasks Remaining</div>
            </div>
            <div className="bg-[#f0f7ff] border border-[#6b8cae]/20 rounded-lg p-3 sm:p-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold text-[#6b8cae]">{week.total}</div>
              <div className="text-[10px] sm:text-xs text-[#6b7280] mt-1">Total Tasks</div>
            </div>
            <div className="bg-[#f8f8f8] border border-[#2d3748]/20 rounded-lg p-3 sm:p-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold text-[#2d3748]">{week.percentage}%</div>
              <div className="text-[10px] sm:text-xs text-[#6b7280] mt-1">Completion Rate</div>
            </div>
          </div>

          {/* Large Progress Bar */}
          <div className="bg-[#f9fafb] rounded-lg p-4 border border-[#e5e7eb]">
            <div className="flex justify-between text-sm text-[#2d3748] mb-2">
              <span className="font-medium">Weekly Progress</span>
              <span className="font-bold">{week.completed} / {week.total}</span>
            </div>
            <div className="bg-[#e5e7eb] rounded-full h-6 overflow-hidden shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#6b8cae] to-[#5a7a9a] transition-all rounded-full flex items-center justify-end pr-2"
                style={{ width: `${Math.max(week.percentage, 5)}%` }}
              >
                {week.percentage >= 15 && (
                  <span className="text-xs font-bold text-white">{week.percentage}%</span>
                )}
              </div>
            </div>
          </div>

          {/* Daily Breakdown Area Chart - Like the reference image */}
          <div className="bg-white border border-[#e5e7eb] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#2d3748] mb-4">Daily Completion Rate</h3>
            <div className="h-[180px] sm:h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="day"
                    tick={{ fontSize: 10, fill: '#6b7280' }}
                    tickLine={false}
                  />
                  <YAxis 
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#6b7280' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                    formatter={(value: number) => [`${value}%`, 'Completion']}
                    labelFormatter={(label) => `Day ${label}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#6b8cae"
                    strokeWidth={2}
                    fill="#6b8cae"
                    fillOpacity={0.3}
                    dot={{ r: 3, fill: '#6b8cae', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#5a7a9a' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Stats Grid */}
          <div className="bg-white border border-[#e5e7eb] rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#2d3748] mb-4">Day-by-Day Performance</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 sm:gap-3">
              {weekDailyData.map((day) => (
                <div key={day.day} className="bg-[#f9fafb] rounded-lg p-2 sm:p-3 text-center border border-[#e5e7eb]">
                  <div className="text-[10px] sm:text-xs text-[#6b7280] mb-1">{day.dayName}</div>
                  <div className="text-sm sm:text-lg font-bold text-[#2d3748]">{day.day}</div>
                  <div className="mt-2 bg-[#e5e7eb] rounded-full h-1.5 sm:h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all ${day.percentage === 100 ? 'bg-[#16a34a]' : 'bg-[#6b8cae]'}`}
                      style={{ width: `${day.percentage}%` }}
                    />
                  </div>
                  <div className="text-[10px] sm:text-xs font-medium text-[#6b7280] mt-1">
                    {day.completed}/{day.goal}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Habit Performance This Week */}
          {habitBreakdown.length > 0 && (
            <div className="bg-white border border-[#e5e7eb] rounded-lg p-4">
              <h3 className="text-sm font-semibold text-[#2d3748] mb-4">Habit Performance This Week</h3>
              <div className="space-y-2 sm:space-y-3 max-h-[200px] overflow-y-auto">
                {habitBreakdown.map((habit, idx) => (
                  <div key={habit.id} className="flex items-center gap-2 sm:gap-3">
                    <span className="text-xs text-[#6b7280] w-4 sm:w-5">{idx + 1}.</span>
                    <span className="text-xs sm:text-sm text-[#2d3748] flex-1 truncate">{habit.name}</span>
                    <div className="w-16 sm:w-24 bg-[#e5e7eb] rounded h-2 sm:h-2.5 overflow-hidden">
                      <div
                        className={`h-full transition-all ${habit.percentage === 100 ? 'bg-[#16a34a]' : 'bg-[#6b8cae]'}`}
                        style={{ width: `${habit.percentage}%` }}
                      />
                    </div>
                    <span className="text-[10px] sm:text-xs font-medium text-[#2d3748] w-8 sm:w-10 text-right">
                      {habit.completed}/{habit.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MonthlyDashboard() {
  const {
    data,
    currentMonthData,
    isLoading,
    setMonth,
    getHabitProgress,
    getGlobalProgress,
    getDayProgress,
    getWeekProgress,
    getCompletionStatus,
  } = useHabits();

  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  
  const habits = useMemo(() => currentMonthData?.habits || [], [currentMonthData]);
  const globalProgress = getGlobalProgress();

  // Calculate daily progress data for area chart
  const dailyProgressData = useMemo(() => {
    if (!data) return [];
    const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
    const progressData = [];
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dayProgress = getDayProgress(day);
      progressData.push({
        day,
        percentage: dayProgress.percentage,
        completed: dayProgress.completed,
        total: dayProgress.total,
      });
    }
    return progressData;
  }, [data, getDayProgress]);

  // Group days by weeks for the overview table
  const weeks = useMemo(() => {
    if (!data) return [];
    const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
    const firstDay = getFirstDayOfMonth(data.currentYear, data.currentMonth);
    const weeksArr: { weekNum: number; days: { day: number; dayName: string }[] }[] = [];
    let currentWeek: { day: number; dayName: string }[] = [];
    let weekNum = 1;

    for (let day = 1; day <= daysInMonth; day++) {
      const dayOfWeek = (firstDay + day - 1) % 7;
      currentWeek.push({ day, dayName: DAY_NAMES_SHORT[dayOfWeek] });
      
      if (dayOfWeek === 6 || day === daysInMonth) {
        weeksArr.push({ weekNum, days: [...currentWeek] });
        currentWeek = [];
        weekNum++;
      }
    }
    return weeksArr;
  }, [data]);

  // Calculate weekly progress data
  const weeklyProgressData = useMemo(() => {
    return weeks.map(week => {
      const progress = getWeekProgress(week.weekNum);
      return {
        week: `Week ${week.weekNum}`,
        weekNum: week.weekNum,
        completed: progress.completed,
        total: progress.total,
        percentage: progress.percentage,
        days: week.days,
      };
    });
  }, [weeks, getWeekProgress]);

  // Calculate top performing habits
  const topHabits = useMemo(() => {
    if (!habits.length) return [];
    return habits
      .map(habit => ({
        ...habit,
        progress: getHabitProgress(habit.id),
      }))
      .sort((a, b) => b.progress.percentage - a.progress.percentage)
      .slice(0, 10);
  }, [habits, getHabitProgress]);

  // Pie chart data
  const pieData = useMemo(() => {
    return [
      { name: 'Completed', value: globalProgress.completed, color: '#6b8cae' },
      { name: 'Left', value: Math.max(0, globalProgress.total - globalProgress.completed), color: '#e5e7eb' },
    ];
  }, [globalProgress]);

  // Global progress per day (for the overview bar chart)
  const dailyBarsData = useMemo(() => {
    if (!data || !currentMonthData) return [];
    const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
    const result = [];

    for (let day = 1; day <= daysInMonth; day++) {
      let completed = 0;
      habits.forEach(habit => {
        if (currentMonthData.completions[day]?.[habit.id]) {
          completed++;
        }
      });
      result.push({
        day,
        completed,
        goal: habits.length,
      });
    }
    return result;
  }, [data, currentMonthData, habits]);

  // Years for dropdown
  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6b8cae]"></div>
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-4 bg-[#f5f5f5] min-h-screen">
      <div className="grid grid-cols-12 gap-2 sm:gap-4">
        
        {/* Left Column - TRC Title & Area Chart */}
        <div className="col-span-12 lg:col-span-8">
          {/* Top Row: Title Card + Area Chart */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-3 sm:mb-4">
            {/* TRC Title Box */}
            <div className="bg-white border border-[#b0b0b0] p-4 min-w-[180px]">
              <h2 className="text-xl font-bold text-[#2d3748] border-b border-[#6b8cae] pb-2 mb-2">
                TRC
              </h2>
              <p className="text-[#6b8cae] text-sm">- {MONTH_NAMES[data.currentMonth]} -</p>
              
              {/* Calendar Settings */}
              <div className="mt-4 border border-[#d0d0d0] p-2">
                <div className="text-xs font-semibold text-[#2d3748] bg-[#d9e2ec] px-2 py-1 mb-2">
                  CALENDER SETTINGS
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-[#2d3748] w-14">YEAR</span>
                  <select
                    value={data.currentYear}
                    onChange={(e) => setMonth(parseInt(e.target.value), data.currentMonth)}
                    aria-label="Select year"
                    className="flex-1 text-xs font-semibold border border-[#d0d0d0] px-2 py-1 bg-white text-[#111]"
                  >
                    {years.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#2d3748] w-14">MONTH</span>
                  <select
                    value={data.currentMonth}
                    onChange={(e) => setMonth(data.currentYear, parseInt(e.target.value))}
                    aria-label="Select month"
                    className="flex-1 text-xs font-semibold border border-[#d0d0d0] px-2 py-1 bg-white text-[#111]"
                  >
                    {MONTH_NAMES.map((month, idx) => (
                      <option key={idx} value={idx}>{month}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Area Chart */}
            <div className="flex-1 bg-white border border-[#b0b0b0] p-4">
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyProgressData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis 
                      dataKey="day" 
                      tick={{ fontSize: 10 }} 
                      tickLine={false}
                      axisLine={{ stroke: '#d0d0d0' }}
                    />
                    <YAxis 
                      domain={[0, 100]} 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                      axisLine={{ stroke: '#d0d0d0' }}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${value}%`, 'Progress']}
                      labelFormatter={(label) => `Day ${label}`}
                      contentStyle={{ 
                        borderRadius: '4px', 
                        border: '1px solid #d0d0d0',
                        fontSize: '12px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="percentage" 
                      stroke="#6b8cae" 
                      strokeWidth={2}
                      fill="#d9e8f5"
                      dot={{ fill: '#6b8cae', strokeWidth: 0, r: 3 }}
                      activeDot={{ r: 5, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Overview Table with Weekly Bars - Using proper table structure */}
          <div className="overflow-x-auto -mx-2 sm:mx-0">
            <table className="bg-white border border-[#b0b0b0] border-collapse" style={{ tableLayout: 'fixed' }}>
              <colgroup>
                <col style={{ width: '120px', minWidth: '120px' }} />
                {weeklyProgressData.map((week) => (
                  <col key={week.weekNum} style={{ width: `${Math.max(week.days.length * 28, 120)}px`, minWidth: `${Math.max(week.days.length * 28, 120)}px` }} />
                ))}
              </colgroup>
              
              {/* Header Row */}
              <thead>
                <tr className="border-b border-[#b0b0b0]">
                  <th className="px-3 py-2 bg-[#d9e2ec] border-r border-[#b0b0b0] font-semibold text-sm text-[#2d3748] text-left">
                    OVERVIEW
                  </th>
                  {weeklyProgressData.map((week) => (
                    <th
                      key={week.weekNum}
                      className="bg-[#d9e2ec] border-r border-[#b0b0b0] text-center last:border-r-0 p-0"
                    >
                      <div className="py-1.5 px-2 font-semibold text-xs text-[#2d3748] border-b border-[#b0b0b0] whitespace-nowrap">
                        WEEK {week.weekNum}
                      </div>
                      <div className="flex justify-center py-1.5">
                        {week.days.map((d) => (
                          <div key={d.day} className="w-7 text-center">
                            <div className="text-[9px] text-[#6b7280] font-normal">{d.dayName}</div>
                            <div className="text-[10px] font-medium text-[#2d3748]">{d.day}</div>
                          </div>
                        ))}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              
              <tbody>
                {/* Global Progress Row with Bars */}
                <tr className="border-b border-[#b0b0b0]">
                  <td className="px-3 py-4 border-r border-[#b0b0b0] font-semibold text-xs text-[#2d3748] bg-[#f8fafc]">
                    GLOBAL<br/>PROGRESS
                  </td>
                  {weeklyProgressData.map((week) => (
                    <td
                      key={week.weekNum}
                      className="border-r border-[#b0b0b0] last:border-r-0 p-0"
                    >
                      <div className="flex items-end justify-center py-2 h-[72px]">
                        {week.days.map((d) => {
                          const dayData = dailyBarsData.find(dd => dd.day === d.day);
                          const height = dayData && dayData.goal > 0 
                            ? Math.max(8, (dayData.completed / dayData.goal) * 56) 
                            : 8;
                          return (
                            <div
                              key={d.day}
                              className="w-5 mx-[2px] bg-[#6b8cae] rounded-t-sm transition-all hover:bg-[#5a7a9a]"
                              style={{ height: `${height}px` }}
                              title={`Day ${d.day}: ${dayData?.completed || 0}/${dayData?.goal || 0}`}
                            />
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Completed Row */}
                <tr className="border-b border-[#d0d0d0] bg-white">
                  <td className="px-3 py-1.5 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right font-medium">
                    COMPLETED
                  </td>
                  {weeklyProgressData.map((week) => (
                    <td
                      key={week.weekNum}
                      className="border-r border-[#d0d0d0] last:border-r-0 p-0"
                    >
                      <div className="flex justify-center py-1.5">
                        {week.days.map((d) => {
                          const dayData = dailyBarsData.find(dd => dd.day === d.day);
                          return (
                            <div key={d.day} className="w-7 text-center text-[11px] text-[#16a34a] font-medium">
                              {dayData?.completed || 0}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Goal Row */}
                <tr className="border-b border-[#d0d0d0] bg-[#f9fafb]">
                  <td className="px-3 py-1.5 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right font-medium">
                    GOAL
                  </td>
                  {weeklyProgressData.map((week) => (
                    <td
                      key={week.weekNum}
                      className="border-r border-[#d0d0d0] last:border-r-0 p-0"
                    >
                      <div className="flex justify-center py-1.5">
                        {week.days.map((d) => {
                          const dayData = dailyBarsData.find(dd => dd.day === d.day);
                          return (
                            <div key={d.day} className="w-7 text-center text-[11px] text-[#6b7280] font-medium">
                              {dayData?.goal || 0}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Left Row */}
                <tr className="border-b border-[#d0d0d0] bg-white">
                  <td className="px-3 py-1.5 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right font-medium">
                    LEFT
                  </td>
                  {weeklyProgressData.map((week) => (
                    <td
                      key={week.weekNum}
                      className="border-r border-[#d0d0d0] last:border-r-0 p-0"
                    >
                      <div className="flex justify-center py-1.5">
                        {week.days.map((d) => {
                          const dayData = dailyBarsData.find(dd => dd.day === d.day);
                          const left = (dayData?.goal || 0) - (dayData?.completed || 0);
                          return (
                            <div key={d.day} className={`w-7 text-center text-[11px] font-medium ${left > 0 ? 'text-[#dc2626]' : 'text-[#16a34a]'}`}>
                              {Math.max(0, left)}
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Weekly Progress Row - Clickable */}
                <tr className="bg-[#f8fafc]">
                  <td className="px-3 py-3 border-r border-[#d0d0d0] text-xs font-semibold text-[#2d3748] text-right">
                    WEEKLY<br/>PROGRESS
                    <div className="text-[9px] text-[#6b7280] font-normal mt-1">Click for details</div>
                  </td>
                  {weeklyProgressData.map((week) => (
                    <td
                      key={week.weekNum}
                      className="border-r border-[#d0d0d0] last:border-r-0 p-0"
                    >
                      <button
                        onClick={() => setSelectedWeek(week.weekNum)}
                        className="w-full py-3 px-2 hover:bg-[#e8f0f8] transition-colors cursor-pointer"
                        aria-label={`View Week ${week.weekNum} details`}
                      >
                        <div className="text-center text-xs text-[#2d3748] mb-1.5 font-medium">
                          {week.completed}/{week.total}
                        </div>
                        <div className="bg-[#e5e7eb] rounded h-4 overflow-hidden shadow-inner">
                          <div
                            className="h-full bg-gradient-to-r from-[#6b8cae] to-[#5a7a9a] transition-all rounded"
                            style={{ width: `${week.percentage}%` }}
                          />
                        </div>
                        <div className="text-center text-xs font-bold text-[#2d3748] mt-1.5">
                          {week.percentage}%
                        </div>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column - Pie Chart & Top Habits */}
        <div className="col-span-12 lg:col-span-4 space-y-4">
          {/* Overview Monthly Progress - Pie Chart */}
          <div className="bg-white border border-[#b0b0b0]">
            <div className="bg-[#d9e2ec] px-3 py-2 border-b border-[#b0b0b0]">
              <div className="font-semibold text-sm text-[#2d3748] text-center">OVERVIEW MONTHLY PROGRESS</div>
            </div>
            <div className="p-4">
              <div className="h-[160px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number, name: string) => [value, name]}
                      contentStyle={{ 
                        borderRadius: '4px', 
                        border: '1px solid #d0d0d0',
                        fontSize: '12px'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-lg font-bold text-[#2d3748]">{globalProgress.percentage}%</div>
                    <div className="text-[10px] text-[#6b7280]">COMPL.</div>
                  </div>
                </div>
              </div>
              <div className="flex justify-center gap-6 text-xs mt-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#e5e7eb]"></div>
                  <span className="text-[#2d3748]">LEFT</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#6b8cae]"></div>
                  <span className="text-[#2d3748]">COMPL.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top 10 Daily Habits */}
          <div className="bg-white border border-[#b0b0b0]">
            <div className="bg-[#d9e2ec] px-3 py-2 border-b border-[#b0b0b0]">
              <div className="font-semibold text-sm text-[#2d3748] text-center">TOP 10 DAILY HABITS</div>
            </div>
            <div className="p-3">
              {topHabits.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">No habits tracked yet</p>
              ) : (
                <div className="space-y-2">
                  {topHabits.map((habit, index) => (
                    <div key={habit.id} className="flex items-center gap-2 text-xs">
                      <div className="w-5 text-center font-medium text-[#2d3748]">{index + 1}</div>
                      <div className="flex-1 truncate text-[#2d3748]">{habit.name}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {habits.length === 0 && (
        <div className="mt-8 text-center py-12 bg-white rounded border border-[#b0b0b0]">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-600 mb-2">No data to display</h3>
          <p className="text-gray-500">Add habits in the Daily Habit Grid to see your dashboard!</p>
        </div>
      )}

      {/* Weekly Progress Modal */}
      {selectedWeek && (() => {
        const weekData = weeklyProgressData.find(w => w.weekNum === selectedWeek);
        if (!weekData) return null;
        
        return (
          <WeeklyProgressModal
            week={weekData}
            dailyBarsData={dailyBarsData}
            habits={habits}
            getCompletionStatus={getCompletionStatus}
            onClose={() => setSelectedWeek(null)}
          />
        );
      })()}
    </div>
  );
}
