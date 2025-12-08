'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { HabitProvider, useHabits } from '../context/HabitContext';
import DailyHabitGrid from '../components/DailyHabitGrid';
import MonthlyDashboard from '../components/MonthlyDashboard';
import Settings from '../components/Settings';
import { MONTH_NAMES } from '../types';

type View = 'grid' | 'dashboard' | 'settings';

function AppContent() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const { data, setMonth } = useHabits();

  const handlePrevMonth = () => {
    if (!data) return;
    const newMonth = data.currentMonth === 0 ? 11 : data.currentMonth - 1;
    const newYear = data.currentMonth === 0 ? data.currentYear - 1 : data.currentYear;
    setMonth(newYear, newMonth);
  };

  const handleNextMonth = () => {
    if (!data) return;
    const newMonth = data.currentMonth === 11 ? 0 : data.currentMonth + 1;
    const newYear = data.currentMonth === 11 ? data.currentYear + 1 : data.currentYear;
    setMonth(newYear, newMonth);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex flex-col">
      {/* Top Header Bar */}
      <header className="bg-[#4a5568] text-white shadow-md sticky top-0 z-20">
        <div className="px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/icons/icon-512x512.svg" alt="TRC" width={32} height={32} />
            <h1 className="text-lg font-bold">TRC</h1>
          </div>

          {/* Month Navigator */}
          {data && (
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-[#66748b] rounded transition-colors"
                aria-label="Previous month"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="text-center min-w-[120px]">
                <span className="font-semibold text-sm">
                  {MONTH_NAMES[data.currentMonth]} {data.currentYear}
                </span>
              </div>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-[#2d3748] rounded transition-colors"
                aria-label="Next month"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          )}

          {/* Settings Button */}
          <button
            onClick={() => setCurrentView(currentView === 'settings' ? 'dashboard' : 'settings')}
            className={`p-1.5 rounded transition-colors ${
              currentView === 'settings' ? 'bg-[#6b8cae]' : 'hover:bg-[#2d3748]'
            }`}
            aria-label="Settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      {currentView !== 'settings' && (
        <nav className="bg-white border-b border-[#d0d0d0] sticky top-[44px] z-10">
          <div className="px-4">
            <div className="flex">
              <button
                onClick={() => setCurrentView('dashboard')}
                className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                  currentView === 'dashboard'
                    ? 'border-[#6b8cae] text-[#6b8cae]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                  </svg>
                  Monthly Dashboard
                </span>
              </button>
              <button
                onClick={() => setCurrentView('grid')}
                className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                  currentView === 'grid'
                    ? 'border-[#6b8cae] text-[#6b8cae]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                  Daily Habit Grid
                </span>
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full">
        {currentView === 'grid' && <DailyHabitGrid />}
        {currentView === 'dashboard' && <MonthlyDashboard />}
        {currentView === 'settings' && <Settings />}
      </main>

      {/* Footer */}
      <footer className="bg-[#4a5568] text-gray-300 text-center py-3 text-xs">
        <p>TRC • Free forever • 100% client-side storage • Works offline • v0.0.0.1/KN</p>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <HabitProvider>
      <AppContent />
    </HabitProvider>
  );
}