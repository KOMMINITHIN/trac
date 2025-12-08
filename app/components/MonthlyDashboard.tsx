'use client';

import React, { useMemo } from 'react';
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
} from 'recharts';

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
  } = useHabits();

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

          {/* Overview Table with Weekly Bars */}
          <div className="overflow-x-auto -mx-2 sm:mx-0">
            <div className="bg-white border border-[#b0b0b0] min-w-max inline-block">
            {/* Header Row */}
            <div className="flex border-b border-[#b0b0b0]">
              <div className="w-[120px] min-w-[120px] px-3 py-2 bg-[#d9e2ec] border-r border-[#b0b0b0] font-semibold text-sm text-[#2d3748]">
                OVERVIEW
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 bg-[#d9e2ec] border-r border-[#b0b0b0] text-center last:border-r-0 min-w-[120px]"
                >
                  <div className="py-1 px-2 font-semibold text-xs text-[#2d3748] border-b border-[#b0b0b0] whitespace-nowrap">
                    WEEK {week.weekNum}
                  </div>
                  <div className="flex justify-center py-1">
                    {week.days.map((d) => (
                      <div key={d.day} className="w-[24px] text-center">
                        <div className="text-[9px] text-[#6b7280]">{d.dayName}</div>
                        <div className="text-[10px] font-medium text-[#2d3748]">{d.day}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Global Progress Row with Bars */}
            <div className="flex border-b border-[#b0b0b0]">
              <div className="w-[120px] min-w-[120px] px-3 py-4 border-r border-[#b0b0b0] font-semibold text-xs text-[#2d3748]">
                GLOBAL PROGRESS
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 border-r border-[#b0b0b0] last:border-r-0 flex items-end justify-center py-2 gap-[2px]"
                >
                  {week.days.map((d) => {
                    const dayData = dailyBarsData.find(dd => dd.day === d.day);
                    const height = dayData && dayData.goal > 0 
                      ? Math.max(4, (dayData.completed / dayData.goal) * 60) 
                      : 4;
                    return (
                      <div
                        key={d.day}
                        className="w-[18px] bg-[#6b8cae] rounded-t-sm"
                        style={{ height: `${height}px` }}
                        title={`Day ${d.day}: ${dayData?.completed || 0}/${dayData?.goal || 0}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Completed Row */}
            <div className="flex border-b border-[#d0d0d0]">
              <div className="w-[120px] min-w-[120px] px-3 py-1 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right">
                COMPLETED
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 border-r border-[#d0d0d0] last:border-r-0 flex justify-center py-1 gap-[2px]"
                >
                  {week.days.map((d) => {
                    const dayData = dailyBarsData.find(dd => dd.day === d.day);
                    return (
                      <div key={d.day} className="w-[24px] text-center text-[10px] text-[#2d3748]">
                        {dayData?.completed || 0}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Goal Row */}
            <div className="flex border-b border-[#d0d0d0]">
              <div className="w-[120px] min-w-[120px] px-3 py-1 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right">
                GOAL
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 border-r border-[#d0d0d0] last:border-r-0 flex justify-center py-1 gap-[2px]"
                >
                  {week.days.map((d) => {
                    const dayData = dailyBarsData.find(dd => dd.day === d.day);
                    return (
                      <div key={d.day} className="w-[24px] text-center text-[10px] text-[#2d3748]">
                        {dayData?.goal || 0}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Left Row */}
            <div className="flex border-b border-[#d0d0d0]">
              <div className="w-[120px] min-w-[120px] px-3 py-1 border-r border-[#d0d0d0] text-xs text-[#2d3748] text-right">
                LEFT
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 border-r border-[#d0d0d0] last:border-r-0 flex justify-center py-1 gap-[2px]"
                >
                  {week.days.map((d) => {
                    const dayData = dailyBarsData.find(dd => dd.day === d.day);
                    const left = (dayData?.goal || 0) - (dayData?.completed || 0);
                    return (
                      <div key={d.day} className="w-[24px] text-center text-[10px] text-[#2d3748]">
                        {Math.max(0, left)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Weekly Progress Row */}
            <div className="flex">
              <div className="w-[120px] min-w-[120px] px-3 py-2 border-r border-[#d0d0d0] text-xs font-semibold text-[#2d3748] text-right">
                WEEKLY PROGRESS
              </div>
              {weeklyProgressData.map((week) => (
                <div
                  key={week.weekNum}
                  className="flex-1 border-r border-[#d0d0d0] last:border-r-0 py-2 px-2"
                >
                  <div className="text-center text-xs text-[#2d3748] mb-1">
                    {week.completed}/{week.total}
                  </div>
                  <div className="bg-[#e5e7eb] rounded-sm h-3 overflow-hidden">
                    <div
                      className="h-full bg-[#6b8cae] transition-all"
                      style={{ width: `${week.percentage}%` }}
                    />
                  </div>
                  <div className="text-center text-xs font-semibold text-[#2d3748] mt-1">
                    {week.percentage}%
                  </div>
                </div>
              ))}
            </div>
            </div>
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
    </div>
  );
}
