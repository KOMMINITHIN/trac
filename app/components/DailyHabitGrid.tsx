'use client';

import React, { useState } from 'react';
import { useHabits } from '../context/HabitContext';
import { getDaysInMonth, getFirstDayOfMonth, DAY_NAMES_SHORT } from '../types';

export default function DailyHabitGrid() {
  const {
    data,
    currentMonthData,
    isLoading,
    addHabit,
    deleteHabit,
    renameHabit,
    updateHabitGoal,
    toggleCompletion,
    getCompletionStatus,
    getHabitProgress,
  } = useHabits();

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitGoal, setNewHabitGoal] = useState(30);
  const [editingHabit, setEditingHabit] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editGoal, setEditGoal] = useState(30);
  const [showAddForm, setShowAddForm] = useState(false);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6b8cae]"></div>
      </div>
    );
  }

  const daysInMonth = getDaysInMonth(data.currentYear, data.currentMonth);
  const firstDayOfMonth = getFirstDayOfMonth(data.currentYear, data.currentMonth);
  const habits = currentMonthData?.habits || [];

  // Group days by weeks (like in the reference image)
  const weeks: { weekNum: number; days: { day: number; dayName: string }[] }[] = [];
  let currentWeek: { day: number; dayName: string }[] = [];
  let weekNum = 1;

  for (let day = 1; day <= daysInMonth; day++) {
    const dayOfWeek = (firstDayOfMonth + day - 1) % 7;
    currentWeek.push({ day, dayName: DAY_NAMES_SHORT[dayOfWeek] });
    
    if (dayOfWeek === 6 || day === daysInMonth) {
      weeks.push({ weekNum, days: [...currentWeek] });
      currentWeek = [];
      weekNum++;
    }
  }

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newHabitName.trim()) {
      addHabit(newHabitName.trim(), newHabitGoal);
      setNewHabitName('');
      setNewHabitGoal(30);
      setShowAddForm(false);
    }
  };

  const handleStartEdit = (habitId: string, name: string, goal: number) => {
    setEditingHabit(habitId);
    setEditName(name);
    setEditGoal(goal);
  };

  const handleSaveEdit = () => {
    if (editingHabit && editName.trim()) {
      renameHabit(editingHabit, editName.trim());
      updateHabitGoal(editingHabit, editGoal);
      setEditingHabit(null);
    }
  };

  // Calculate overall progress stats
  const overallStats = habits.map(habit => {
    const progress = getHabitProgress(habit.id);
    return {
      ...habit,
      completed: progress.completed,
      goal: progress.goal,
      percentage: progress.percentage,
      left: Math.max(0, progress.goal - progress.completed),
    };
  });

  return (
    <div className="px-2 sm:px-4 py-4 max-w-full">
      {/* Add Habit Button */}
      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-[#6b8cae] text-white rounded hover:bg-[#5a7a9a] transition-colors flex items-center gap-2 text-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          Add Habit
        </button>
      </div>

      {/* Add Habit Form */}
      {showAddForm && (
        <div className="mb-4 p-3 sm:p-4 bg-white rounded border border-[#d0d0d0]">
          <form onSubmit={handleAddHabit} className="flex flex-col md:flex-row gap-3">
            <label className="sr-only" htmlFor="new-habit-name">Habit name</label>
            <input
              type="text"
              id="new-habit-name"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              placeholder="Habit name..."
              className="flex-1 px-3 py-2 border border-[#d0d0d0] rounded text-sm focus:outline-none focus:border-[#6b8cae] text-[#111] placeholder:text-[#333]"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600" htmlFor="new-habit-goal">Goal:</label>
              <input
                type="number"
                id="new-habit-goal"
                value={newHabitGoal}
                onChange={(e) => setNewHabitGoal(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max="31"
                className="w-16 px-2 py-2 border border-[#d0d0d0] rounded text-sm text-center focus:outline-none focus:border-[#6b8cae] text-[#111] placeholder:text-[#333]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 bg-[#6b8cae] text-white rounded text-sm hover:bg-[#5a7a9a]"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 bg-gray-400 text-white rounded text-sm hover:bg-gray-500"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex gap-4">
        {/* Main Habit Grid Table */}
        <div className="flex-1 overflow-x-auto -mx-2 sm:mx-0">
          <div className="bg-white border border-[#b0b0b0] min-w-max inline-block">
            {/* Header Row with Week Labels */}
            <div className="flex border-b border-[#b0b0b0]">
              <div className="w-[140px] min-w-[140px] px-3 py-2 bg-[#d9e2ec] border-r border-[#b0b0b0] font-semibold text-sm text-[#2d3748]">
                DAILY HABITS
              </div>
              <div className="w-[60px] min-w-[60px] px-2 py-2 bg-[#d9e2ec] border-r border-[#b0b0b0] font-semibold text-xs text-[#2d3748] text-center">
                GOALS
              </div>
              {weeks.map((week) => {
                // Ensure minimum width of 56px (2 days) for proper "WEEK X" text display
                const columnWidth = Math.max(week.days.length * 28, 56);
                return (
                <div
                  key={week.weekNum}
                  className="bg-[#d9e2ec] border-r border-[#b0b0b0] text-center last:border-r-0"
                  style={{ width: `${columnWidth}px`, minWidth: `${columnWidth}px` }}
                >
                  <div className="py-1 px-1 font-semibold text-xs text-[#2d3748] border-b border-[#b0b0b0] whitespace-nowrap text-center">
                    WEEK {week.weekNum}
                  </div>
                  <div className="flex justify-center">
                    {week.days.map((d) => (
                      <div key={d.day} className="w-7 text-center py-1 border-r border-[#d0d0d0] last:border-r-0">
                        <div className="text-[10px] text-[#6b7280]">{d.dayName}</div>
                        <div className="text-xs font-medium text-[#2d3748]">{d.day}</div>
                      </div>
                    ))}
                  </div>
                </div>
                );
              })}
            </div>

            {/* Habit Rows */}
            {habits.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <p>No habits yet. Click &quot;Add Habit&quot; to get started!</p>
              </div>
            ) : (
              habits.map((habit, idx) => {
                const isEditing = editingHabit === habit.id;
                
                return (
                  <div
                    key={habit.id}
                    className={`flex border-b border-[#d0d0d0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f9fafb]'}`}
                  >
                    {/* Habit Name */}
                    <div className="w-[140px] min-w-[140px] px-3 py-2 border-r border-[#d0d0d0] text-right">
                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <label className="sr-only" htmlFor={`edit-name-${habit.id}`}>Edit habit name</label>
                          <input
                            type="text"
                            id={`edit-name-${habit.id}`}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-1 py-0.5 border rounded text-xs w-full"
                            autoFocus
                          />
                          <button onClick={handleSaveEdit} className="text-green-600 text-xs">✓</button>
                          <button onClick={() => setEditingHabit(null)} className="text-gray-500 text-xs">✕</button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1 group">
                          <span className="text-sm text-[#2d3748]">{habit.name}</span>
                          <div className="opacity-0 group-hover:opacity-100 flex gap-0.5">
                            <button
                              onClick={() => handleStartEdit(habit.id, habit.name, habit.goal)}
                              className="text-[#6b8cae] text-xs hover:text-[#4a6a8a]"
                              title="Edit"
                            >
                              ✎
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`Delete "${habit.name}"?`)) {
                                  deleteHabit(habit.id);
                                }
                              }}
                              className="text-red-400 text-xs hover:text-red-600"
                              title="Delete"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Goal */}
                    <div className="w-[60px] min-w-[60px] px-2 py-2 border-r border-[#d0d0d0] text-center text-sm text-[#2d3748]">
                      {isEditing ? (
                        <>
                          <label className="sr-only" htmlFor={`edit-goal-${habit.id}`}>Edit habit goal</label>
                          <input
                            type="number"
                            id={`edit-goal-${habit.id}`}
                            value={editGoal}
                            onChange={(e) => setEditGoal(Math.max(1, parseInt(e.target.value) || 1))}
                            min="1"
                            max="31"
                            className="w-full px-1 py-0.5 border rounded text-xs text-center"
                          />
                        </>
                      ) : (
                        habit.goal
                      )}
                    </div>

                    {/* Day Checkboxes */}
                    {weeks.map((week) => {
                      const columnWidth = Math.max(week.days.length * 28, 56);
                      return (
                      <div
                        key={`${habit.id}-week-${week.weekNum}`}
                        className="flex border-r border-[#d0d0d0] last:border-r-0 justify-center"
                        style={{ width: `${columnWidth}px`, minWidth: `${columnWidth}px` }}
                      >
                        {week.days.map((d) => {
                          const isCompleted = getCompletionStatus(d.day, habit.id);
                          return (
                            <div
                              key={`${habit.id}-${d.day}`}
                              className="w-7 h-8 flex items-center justify-center border-r border-[#e5e7eb] last:border-r-0"
                            >
                              <button
                                onClick={() => toggleCompletion(d.day, habit.id)}
                                aria-label={`Toggle ${habit.name} for day ${d.day}`}
                                className={`w-5 h-5 rounded-sm border-2 flex items-center justify-center transition-all ${
                                  isCompleted
                                    ? 'bg-[#6b8cae] border-[#6b8cae] text-white'
                                    : 'bg-[#e8f0f8] border-[#a8c5db] hover:border-[#6b8cae]'
                                }`}
                              >
                                {isCompleted && (
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Overall Progress Panel (Right Side) */}
        {habits.length > 0 && (
          <div className="w-[280px] min-w-[280px] bg-white border border-[#b0b0b0]">
            {/* Header */}
            <div className="bg-[#d9e2ec] px-3 py-2 border-b border-[#b0b0b0]">
              <div className="font-semibold text-sm text-[#2d3748] text-center">OVERALL PROGRESS</div>
            </div>

            {/* Column Headers */}
            <div className="flex border-b border-[#b0b0b0] bg-[#e8eff5] text-xs font-semibold text-[#2d3748]">
              <div className="w-[60px] px-2 py-2 text-center border-r border-[#d0d0d0]">DONE</div>
              <div className="w-10 px-2 py-2 text-center border-r border-[#d0d0d0]">LEFT</div>
              <div className="flex-1 px-2 py-2 text-center">PROGRESS</div>
            </div>

            {/* Progress Rows */}
            {overallStats.map((stat, idx) => (
              <div
                key={stat.id}
                className={`flex border-b border-[#e5e7eb] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f9fafb]'}`}
              >
                <div className="w-[60px] px-2 py-2 text-center text-sm text-[#2d3748] border-r border-[#e5e7eb]">
                  {stat.completed}
                </div>
                <div className="w-10 px-2 py-2 text-center text-sm text-[#2d3748] border-r border-[#e5e7eb]">
                  {stat.left}
                </div>
                <div className="flex-1 px-2 py-2 flex items-center gap-2">
                  <div className="flex-1 bg-[#e5e7eb] rounded-sm h-4 overflow-hidden">
                    <div
                      className="h-full bg-[#6b8cae] transition-all"
                      style={{ width: `${stat.percentage}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-[#2d3748] min-w-[35px] text-right">
                    {stat.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
