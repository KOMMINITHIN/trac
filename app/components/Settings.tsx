'use client';

import React, { useRef, useState, useMemo } from 'react';
import { useHabits } from '../context/HabitContext';
import { MONTH_NAMES, getDaysInMonth } from '../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function Settings() {
  const {
    data,
    currentMonthData,
    setMonth,
    exportData,
    importData,
    resetMonth,
    getHabitProgress,
    getGlobalProgress,
    getWeekProgress,
    getDayProgress,
  } = useHabits();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const habits = useMemo(() => currentMonthData?.habits || [], [currentMonthData]);
  const globalProgress = getGlobalProgress();

  // Calculate statistics for sharing
  const shareStats = useMemo(() => {
    if (!data || !habits.length) return null;
    
    const habitStats = habits.map(h => ({
      name: h.name,
      ...getHabitProgress(h.id)
    })).sort((a, b) => b.percentage - a.percentage);

    const bestHabit = habitStats[0];
    const totalDays = getDaysInMonth(data.currentYear, data.currentMonth);
    
    // Calculate daily progress data for chart
    const dailyProgressData = [];
    for (let day = 1; day <= totalDays; day++) {
      const dayProgress = getDayProgress(day);
      dailyProgressData.push({
        day,
        percentage: dayProgress.percentage,
        completed: dayProgress.completed,
        total: dayProgress.total,
      });
    }
    
    // Calculate week stats
    const weekStats = [];
    for (let w = 1; w <= 6; w++) {
      const progress = getWeekProgress(w);
      if (progress.total > 0) {
        weekStats.push({ week: w, ...progress });
      }
    }
    const bestWeek = weekStats.reduce((best, curr) => 
      curr.percentage > (best?.percentage || 0) ? curr : best, weekStats[0]);
    const worstWeek = weekStats.reduce((worst, curr) => 
      curr.percentage < (worst?.percentage || 100) ? curr : worst, weekStats[0]);

    return {
      month: MONTH_NAMES[data.currentMonth],
      year: data.currentYear,
      totalHabits: habits.length,
      totalDays,
      completed: globalProgress.completed,
      total: globalProgress.total,
      percentage: globalProgress.percentage,
      bestHabit,
      bestWeek,
      worstWeek,
      habitStats,
      dailyProgressData,
    };
  }, [data, habits, getHabitProgress, getWeekProgress, getDayProgress, globalProgress]);

  if (!data) return null;

  const handleExport = () => {
    const jsonData = exportData();
    const blob = new Blob([jsonData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trc-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        const success = importData(content);
        if (success) {
          setImportStatus({ type: 'success', message: 'Data imported successfully!' });
        } else {
          setImportStatus({ type: 'error', message: 'Invalid data format.' });
        }
      } catch {
        setImportStatus({ type: 'error', message: 'Failed to parse the file.' });
      }
    };
    reader.readAsText(file);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleResetMonth = () => {
    resetMonth();
    setShowResetConfirm(false);
  };

  const generateShareText = () => {
    if (!shareStats) return '';
    
    const progressBar = (pct: number) => {
      const filled = Math.round(pct / 10);
      return '█'.repeat(filled) + '░'.repeat(10 - filled);
    };

    let text = `
╔══════════════════════════════════════╗
║         📊 TRC MONTHLY REPORT        ║
║        ${shareStats.month} ${shareStats.year}                  ║
╚══════════════════════════════════════╝

📈 OVERALL PROGRESS
${progressBar(shareStats.percentage)} ${shareStats.percentage}%
✅ ${shareStats.completed} / ${shareStats.total} tasks completed

📋 SUMMARY
• Total Habits: ${shareStats.totalHabits}
• Days in Month: ${shareStats.totalDays}
• Completion Rate: ${shareStats.percentage}%

`;

    if (shareStats.bestHabit) {
      text += `🏆 BEST HABIT
• ${shareStats.bestHabit.name}: ${shareStats.bestHabit.percentage}%

`;
    }

    if (shareStats.bestWeek && shareStats.worstWeek) {
      text += `📅 WEEKLY INSIGHTS
• Best Week: Week ${shareStats.bestWeek.week} (${shareStats.bestWeek.percentage}%)
• Needs Work: Week ${shareStats.worstWeek.week} (${shareStats.worstWeek.percentage}%)

`;
    }

    text += `📊 ALL HABITS
`;
    shareStats.habitStats.forEach((h, i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
      text += `${medal} ${h.name}: ${h.percentage}% (${h.completed}/${h.goal})\n`;
    });

    text += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Generated by TRC - Free Habit Tracker
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    return text;
  };

  const copyToClipboard = async () => {
    const text = generateShareText();
    try {
      await navigator.clipboard.writeText(text);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const downloadAsImage = () => {
    // Create a professional styled report image
    if (!shareStats) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 800;
    const height = 1200;
    canvas.width = width;
    canvas.height = height;

    // Background - clean white with subtle gradient
    const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
    bgGradient.addColorStop(0, '#ffffff');
    bgGradient.addColorStop(1, '#f8fafc');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Header bar
    const headerGradient = ctx.createLinearGradient(0, 0, width, 0);
    headerGradient.addColorStop(0, '#6b8cae');
    headerGradient.addColorStop(1, '#5a7a9a');
    ctx.fillStyle = headerGradient;
    ctx.fillRect(0, 0, width, 120);

    // Header text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('TRC Monthly Report', width / 2, 55);
    ctx.font = '18px Arial';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(`${shareStats.month} ${shareStats.year}`, width / 2, 90);

    // Main percentage circle
    const centerX = width / 2;
    const centerY = 240;
    const radius = 80;
    
    // Background circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#e5e7eb';
    ctx.fill();
    
    // Progress arc
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI * shareStats.percentage / 100));
    ctx.strokeStyle = shareStats.percentage >= 70 ? '#16a34a' : shareStats.percentage >= 40 ? '#6b8cae' : '#dc2626';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.stroke();
    
    // Percentage text
    ctx.fillStyle = '#2d3748';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${shareStats.percentage}%`, centerX, centerY + 15);
    
    // Subtitle
    ctx.font = '16px Arial';
    ctx.fillStyle = '#6b7280';
    ctx.fillText(`${shareStats.completed} of ${shareStats.total} tasks completed`, centerX, centerY + 50);

    // Stats cards row
    const cardsY = 350;
    const cardWidth = 170;
    const cardGap = 20;
    const startX = (width - (4 * cardWidth + 3 * cardGap)) / 2;
    
    const statsCards = [
      { label: 'Total Habits', value: shareStats.totalHabits.toString(), color: '#16a34a', bg: '#f0fdf4' },
      { label: 'Days Tracked', value: shareStats.totalDays.toString(), color: '#6b8cae', bg: '#f0f7ff' },
      { label: 'Best Week', value: shareStats.bestWeek ? `Week ${shareStats.bestWeek.week}` : '-', color: '#8b5cf6', bg: '#f5f3ff' },
      { label: 'Completion', value: `${shareStats.percentage}%`, color: '#f59e0b', bg: '#fffbeb' },
    ];
    
    statsCards.forEach((card, i) => {
      const x = startX + i * (cardWidth + cardGap);
      
      // Card background
      ctx.fillStyle = card.bg;
      ctx.beginPath();
      ctx.roundRect(x, cardsY, cardWidth, 90, 12);
      ctx.fill();
      
      // Card border
      ctx.strokeStyle = card.color + '40';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Value
      ctx.fillStyle = card.color;
      ctx.font = 'bold 28px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(card.value, x + cardWidth / 2, cardsY + 45);
      
      // Label
      ctx.fillStyle = '#6b7280';
      ctx.font = '13px Arial';
      ctx.fillText(card.label, x + cardWidth / 2, cardsY + 72);
    });

    // Daily Progress Chart
    const chartY = 480;
    const chartHeight = 180;
    const chartWidth = width - 100;
    const chartX = 50;
    
    // Chart title
    ctx.fillStyle = '#2d3748';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('📊 Daily Progress Trend', chartX, chartY);
    
    // Chart background
    ctx.fillStyle = '#f9fafb';
    ctx.beginPath();
    ctx.roundRect(chartX, chartY + 20, chartWidth, chartHeight, 8);
    ctx.fill();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Draw grid lines
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = chartY + 30 + (chartHeight - 20) * (i / 4);
      ctx.beginPath();
      ctx.moveTo(chartX + 10, y);
      ctx.lineTo(chartX + chartWidth - 10, y);
      ctx.stroke();
    }
    
    // Plot daily data
    if (shareStats.dailyProgressData && shareStats.dailyProgressData.length > 0) {
      const dataPoints = shareStats.dailyProgressData;
      const barWidth = Math.max(4, (chartWidth - 40) / dataPoints.length - 2);
      
      dataPoints.forEach((point, i) => {
        const x = chartX + 20 + i * ((chartWidth - 40) / dataPoints.length);
        const barHeight = (point.percentage / 100) * (chartHeight - 40);
        const y = chartY + chartHeight - 10 - barHeight;
        
        // Bar color based on completion
        const barColor = point.percentage >= 80 ? '#16a34a' : point.percentage >= 50 ? '#6b8cae' : point.percentage > 0 ? '#f59e0b' : '#e5e7eb';
        
        ctx.fillStyle = barColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      });
    }

    // Habit Performance Section
    const habitsY = 700;
    ctx.fillStyle = '#2d3748';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('🏆 Habit Performance', chartX, habitsY);
    
    // All habits with progress bars
    shareStats.habitStats.slice(0, 8).forEach((habit, i) => {
      const y = habitsY + 35 + i * 50;
      const barMaxWidth = 300;
      
      // Background row
      if (i % 2 === 0) {
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(chartX, y - 15, chartWidth, 45);
      }
      
      // Rank
      ctx.fillStyle = i < 3 ? '#f59e0b' : '#6b7280';
      ctx.font = i < 3 ? 'bold 16px Arial' : '16px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}.`, chartX + 10, y + 10);
      
      // Habit name
      ctx.fillStyle = '#2d3748';
      ctx.font = '15px Arial';
      ctx.fillText(habit.name.substring(0, 30), chartX + 40, y + 10);
      
      // Progress bar background
      const barX = chartX + 320;
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.roundRect(barX, y - 3, barMaxWidth, 20, 10);
      ctx.fill();
      
      // Progress bar fill
      const progressColor = habit.percentage === 100 ? '#16a34a' : habit.percentage >= 70 ? '#6b8cae' : habit.percentage >= 40 ? '#f59e0b' : '#ef4444';
      ctx.fillStyle = progressColor;
      ctx.beginPath();
      ctx.roundRect(barX, y - 3, barMaxWidth * (habit.percentage / 100), 20, 10);
      ctx.fill();
      
      // Percentage text
      ctx.fillStyle = habit.percentage === 100 ? '#16a34a' : '#2d3748';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'right';
      ctx.fillText(`${habit.percentage}%`, chartX + chartWidth - 10, y + 10);
    });

    // Week Analysis
    const weekY = 1110;
    ctx.fillStyle = '#2d3748';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('📅 Week Analysis', chartX, weekY);
    
    if (shareStats.bestWeek) {
      ctx.font = '14px Arial';
      ctx.fillStyle = '#16a34a';
      ctx.fillText(`Best: Week ${shareStats.bestWeek.week} (${shareStats.bestWeek.percentage}%)`, chartX + 150, weekY);
    }
    if (shareStats.worstWeek) {
      ctx.fillStyle = '#dc2626';
      ctx.fillText(`Needs Work: Week ${shareStats.worstWeek.week} (${shareStats.worstWeek.percentage}%)`, chartX + 400, weekY);
    }

    // Footer
    ctx.fillStyle = '#6b8cae';
    ctx.fillRect(0, height - 50, width, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`Generated by TRC - Free Habit Tracker | ${new Date().toLocaleDateString()} | v0.0.0.1/KN`, width / 2, height - 20);

    // Download
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trc-report-${shareStats.month}-${shareStats.year}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png', 1.0);
  };

  const downloadAsPDF = () => {
    if (!shareStats) return;

    // Create a professional PDF report
    const reportDiv = document.createElement('div');
    reportDiv.style.width = '800px';
    reportDiv.style.padding = '0';
    reportDiv.style.backgroundColor = '#ffffff';
    reportDiv.style.fontFamily = 'Arial, Helvetica, sans-serif';
    reportDiv.style.position = 'absolute';
    reportDiv.style.left = '-9999px';
    reportDiv.style.top = '-9999px';
    
    // Generate daily chart bars HTML
    const dailyBarsHTML = shareStats.dailyProgressData ? shareStats.dailyProgressData.map((point, i) => {
      const barColor = point.percentage >= 80 ? '#16a34a' : point.percentage >= 50 ? '#6b8cae' : point.percentage > 0 ? '#f59e0b' : '#e5e7eb';
      return `<div style="display: flex; flex-direction: column; align-items: center; flex: 1;">
        <div style="width: 100%; height: ${point.percentage}px; max-height: 100px; background: ${barColor}; border-radius: 3px 3px 0 0; min-height: 2px;"></div>
        <span style="font-size: 8px; color: #6b7280; margin-top: 3px;">${point.day}</span>
      </div>`;
    }).join('') : '';

    reportDiv.innerHTML = `
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #6b8cae 0%, #5a7a9a 100%); padding: 40px; text-align: center;">
        <h1 style="color: white; font-size: 36px; margin: 0; font-weight: bold; letter-spacing: 1px;">TRC Monthly Report</h1>
        <p style="color: rgba(255,255,255,0.9); font-size: 20px; margin: 15px 0 0 0;">${shareStats.month} ${shareStats.year}</p>
      </div>

      <div style="padding: 40px;">
        <!-- Main Progress Section -->
        <div style="text-align: center; margin-bottom: 40px;">
          <div style="display: inline-block; position: relative; width: 180px; height: 180px;">
            <svg viewBox="0 0 180 180" style="transform: rotate(-90deg);">
              <circle cx="90" cy="90" r="80" fill="none" stroke="#e5e7eb" stroke-width="15"/>
              <circle cx="90" cy="90" r="80" fill="none" stroke="${shareStats.percentage >= 70 ? '#16a34a' : shareStats.percentage >= 40 ? '#6b8cae' : '#dc2626'}" stroke-width="15" stroke-dasharray="${2 * Math.PI * 80 * shareStats.percentage / 100} ${2 * Math.PI * 80}" stroke-linecap="round"/>
            </svg>
            <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center;">
              <div style="font-size: 48px; font-weight: bold; color: #2d3748;">${shareStats.percentage}%</div>
              <div style="font-size: 12px; color: #6b7280;">Complete</div>
            </div>
          </div>
          <p style="color: #6b7280; font-size: 18px; margin-top: 15px;">${shareStats.completed} of ${shareStats.total} tasks completed</p>
        </div>

        <!-- Stats Cards -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 40px;">
          <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #16a34a; border-radius: 12px; padding: 20px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #16a34a;">${shareStats.totalHabits}</div>
            <div style="color: #166534; font-size: 13px; font-weight: 500;">Total Habits</div>
          </div>
          <div style="background: linear-gradient(135deg, #f0f7ff 0%, #dbeafe 100%); border: 2px solid #6b8cae; border-radius: 12px; padding: 20px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #6b8cae;">${shareStats.totalDays}</div>
            <div style="color: #1e40af; font-size: 13px; font-weight: 500;">Days Tracked</div>
          </div>
          <div style="background: linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%); border: 2px solid #8b5cf6; border-radius: 12px; padding: 20px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #8b5cf6;">${shareStats.bestWeek ? `W${shareStats.bestWeek.week}` : '-'}</div>
            <div style="color: #5b21b6; font-size: 13px; font-weight: 500;">Best Week</div>
          </div>
          <div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; text-align: center;">
            <div style="font-size: 32px; font-weight: bold; color: #f59e0b;">${shareStats.worstWeek ? `W${shareStats.worstWeek.week}` : '-'}</div>
            <div style="color: #b45309; font-size: 13px; font-weight: 500;">Needs Focus</div>
          </div>
        </div>

        <!-- Daily Progress Chart -->
        <div style="margin-bottom: 40px;">
          <h2 style="color: #2d3748; font-size: 20px; margin-bottom: 20px; display: flex; align-items: center;"><span style="margin-right: 10px;">📊</span> Daily Progress Trend</h2>
          <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px;">
            <div style="display: flex; align-items: flex-end; gap: 2px; height: 120px;">
              ${dailyBarsHTML}
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 15px; padding-top: 15px; border-top: 1px solid #e5e7eb;">
              <div style="display: flex; align-items: center; gap: 8px;"><div style="width: 12px; height: 12px; background: #16a34a; border-radius: 3px;"></div><span style="font-size: 12px; color: #6b7280;">≥80% Complete</span></div>
              <div style="display: flex; align-items: center; gap: 8px;"><div style="width: 12px; height: 12px; background: #6b8cae; border-radius: 3px;"></div><span style="font-size: 12px; color: #6b7280;">50-79%</span></div>
              <div style="display: flex; align-items: center; gap: 8px;"><div style="width: 12px; height: 12px; background: #f59e0b; border-radius: 3px;"></div><span style="font-size: 12px; color: #6b7280;">1-49%</span></div>
              <div style="display: flex; align-items: center; gap: 8px;"><div style="width: 12px; height: 12px; background: #e5e7eb; border-radius: 3px;"></div><span style="font-size: 12px; color: #6b7280;">0%</span></div>
            </div>
          </div>
        </div>

        ${shareStats.bestHabit ? `
        <!-- Top Performer -->
        <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #16a34a; border-radius: 12px; padding: 25px; margin-bottom: 40px;">
          <div style="display: flex; align-items: center; margin-bottom: 10px;">
            <span style="font-size: 32px; margin-right: 15px;">🏆</span>
            <div>
              <div style="font-weight: bold; color: #166534; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Top Performer</div>
              <div style="color: #2d3748; font-size: 24px; font-weight: bold;">${shareStats.bestHabit.name}</div>
            </div>
            <div style="margin-left: auto; text-align: right;">
              <div style="font-size: 36px; font-weight: bold; color: #16a34a;">${shareStats.bestHabit.percentage}%</div>
              <div style="font-size: 12px; color: #6b7280;">completion rate</div>
            </div>
          </div>
        </div>
        ` : ''}

        <!-- All Habits Performance -->
        <div style="margin-bottom: 40px;">
          <h2 style="color: #2d3748; font-size: 20px; margin-bottom: 20px; display: flex; align-items: center;"><span style="margin-right: 10px;">📋</span> All Habits Performance</h2>
          <div style="border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%); padding: 15px 20px; font-weight: bold; color: #2d3748; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between;">
              <span>Habit Name</span>
              <span>Progress</span>
            </div>
            ${shareStats.habitStats.map((habit, i) => `
              <div style="padding: 15px 20px; border-bottom: 1px solid #f3f4f6; display: flex; align-items: center; justify-content: space-between; background: ${i % 2 === 0 ? '#ffffff' : '#fafafa'};">
                <div style="display: flex; align-items: center; flex: 1;">
                  <span style="color: ${i < 3 ? '#f59e0b' : '#6b7280'}; width: 30px; font-weight: bold; font-size: 16px;">${i < 3 ? ['🥇', '🥈', '🥉'][i] : (i + 1) + '.'}</span>
                  <span style="color: #2d3748; font-size: 15px; font-weight: ${i < 3 ? '600' : '400'};">${habit.name}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 15px;">
                  <div style="width: 200px; height: 12px; background: #e5e7eb; border-radius: 6px; overflow: hidden;">
                    <div style="width: ${habit.percentage}%; height: 100%; background: ${habit.percentage === 100 ? 'linear-gradient(90deg, #16a34a, #22c55e)' : habit.percentage >= 70 ? 'linear-gradient(90deg, #6b8cae, #7c9fc0)' : habit.percentage >= 40 ? 'linear-gradient(90deg, #f59e0b, #fbbf24)' : 'linear-gradient(90deg, #ef4444, #f87171)'}; border-radius: 6px; transition: width 0.3s;"></div>
                  </div>
                  <span style="color: ${habit.percentage === 100 ? '#16a34a' : habit.percentage >= 70 ? '#6b8cae' : habit.percentage >= 40 ? '#f59e0b' : '#ef4444'}; font-weight: bold; width: 50px; text-align: right; font-size: 16px;">${habit.percentage}%</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Week Analysis -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 40px;">
          <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #16a34a; border-radius: 12px; padding: 20px;">
            <div style="display: flex; align-items: center; margin-bottom: 10px;">
              <span style="font-size: 24px; margin-right: 10px;">🌟</span>
              <span style="font-weight: bold; color: #166534;">Best Performing Week</span>
            </div>
            <div style="font-size: 28px; font-weight: bold; color: #16a34a;">Week ${shareStats.bestWeek?.week || '-'}</div>
            <div style="color: #6b7280;">${shareStats.bestWeek?.percentage || 0}% completion rate</div>
          </div>
          <div style="background: linear-gradient(135deg, #fef3f2 0%, #fecaca 100%); border: 2px solid #dc2626; border-radius: 12px; padding: 20px;">
            <div style="display: flex; align-items: center; margin-bottom: 10px;">
              <span style="font-size: 24px; margin-right: 10px;">💪</span>
              <span style="font-weight: bold; color: #991b1b;">Needs More Focus</span>
            </div>
            <div style="font-size: 28px; font-weight: bold; color: #dc2626;">Week ${shareStats.worstWeek?.week || '-'}</div>
            <div style="color: #6b7280;">${shareStats.worstWeek?.percentage || 0}% completion rate</div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div style="background: linear-gradient(135deg, #6b8cae 0%, #5a7a9a 100%); padding: 25px; text-align: center;">
        <p style="color: white; font-size: 14px; margin: 0;">Generated by TRC - Free Habit Tracker | ${new Date().toLocaleDateString()} | v0.0.0.1/KN</p>
      </div>
    `;

    document.body.appendChild(reportDiv);

    html2canvas(reportDiv, {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      width: 800,
      height: reportDiv.scrollHeight
    }).then(canvas => {
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`trc-report-${shareStats.month}-${shareStats.year}.pdf`);
      document.body.removeChild(reportDiv);
    });
  };

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  return (
    <div className="p-2 sm:p-4 bg-[#f5f5f5] min-h-screen">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-[#2d3748] mb-6">Settings</h2>
        <p className="text-sm text-[#6b7280] mb-6">
          TRC is free for life and runs entirely on your device. No accounts, no servers — your data stays local unless you choose to export it.
        </p>

      {/* Calendar Settings */}
      <div className="bg-white border border-[#b0b0b0] rounded-lg mb-6">
        <div className="bg-[#d9e2ec] px-4 py-3 border-b border-[#b0b0b0]">
          <h3 className="text-lg font-semibold text-[#2d3748] flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#6b8cae]" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
            Calendar Settings
          </h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#6b7280] mb-2">Year</label>
              <select
                value={data.currentYear}
                onChange={(e) => setMonth(parseInt(e.target.value), data.currentMonth)}
                className="w-full px-4 py-2 border border-[#b0b0b0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6b8cae] text-[#2d3748] font-semibold bg-white"
              >
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#6b7280] mb-2">Month</label>
              <select
                value={data.currentMonth}
                onChange={(e) => setMonth(data.currentYear, parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-[#b0b0b0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6b8cae] text-[#2d3748] font-semibold bg-white"
              >
                {MONTH_NAMES.map((month, idx) => (
                  <option key={idx} value={idx}>{month}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="bg-white border border-[#b0b0b0] rounded-lg mb-6">
        <div className="bg-[#d9e2ec] px-4 py-3 border-b border-[#b0b0b0]">
          <h3 className="text-lg font-semibold text-[#2d3748] mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#6b8cae]" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
            Backup & Restore
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            <div>
              <p className="text-sm text-[#6b7280] mb-3">
                Export all your habit data as a JSON file for backup or transfer to another device. Data never leaves your device unless you export it.
              </p>
              <button
                onClick={handleExport}
                className="w-full px-4 py-3 bg-[#6b8cae] text-white rounded-lg hover:bg-[#5a7a9a] transition-colors flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Export Data (Download JSON)
              </button>
            </div>

            <div className="border-t border-[#e5e7eb] pt-4">
              <p className="text-sm text-[#6b7280] mb-3">
                Import previously exported data. This will replace all current data.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
                id="import-file"
              />
              <label
                htmlFor="import-file"
                className="w-full px-4 py-3 bg-[#2d3748] text-white rounded-lg hover:bg-[#1a202c] transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
                Import Data (Upload JSON)
              </label>
            </div>

            {importStatus && (
              <div
                className={`p-3 rounded-lg text-sm ${
                  importStatus.type === 'success'
                    ? 'bg-green-50 text-green-700 border border-green-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {importStatus.message}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Share & Export Reports */}
      <div className="bg-white border border-[#b0b0b0] rounded-lg mb-6">
        <div className="bg-[#d9e2ec] px-4 py-3 border-b border-[#b0b0b0]">
          <h3 className="text-lg font-semibold text-[#2d3748] mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#6b8cae]" viewBox="0 0 20 20" fill="currentColor">
              <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
            </svg>
            Share & Export Reports
          </h3>
        </div>
        <div className="p-6">
          <p className="text-sm text-[#6b7280] mb-4">
            Generate beautiful progress reports to share your achievements or keep as a visual record.
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setShowShareModal(true)}
              disabled={!habits.length}
              className="px-4 py-3 bg-[#6b8cae] text-white rounded-lg hover:bg-[#5a7a9a] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
              </svg>
              Generate Report
            </button>
            <button
              onClick={downloadAsImage}
              disabled={!habits.length}
              className="px-4 py-3 bg-[#2d3748] text-white rounded-lg hover:bg-[#1a202c] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
              </svg>
              Download as Image
            </button>
            <button
              onClick={downloadAsPDF}
              disabled={!habits.length}
              className="px-4 py-3 bg-[#16a34a] text-white rounded-lg hover:bg-[#15803d] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
              </svg>
              Download as PDF
            </button>
          </div>
          {!habits.length && (
            <p className="text-xs text-[#6b7280] mt-2 text-center">Add habits to generate reports</p>
          )}
        </div>
      </div>

      {/* Reset Month */}
      <div className="bg-white border border-[#b0b0b0] rounded-lg">
        <div className="bg-[#d9e2ec] px-4 py-3 border-b border-[#b0b0b0]">
          <h3 className="text-lg font-semibold text-[#2d3748] mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-600" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            Danger Zone
          </h3>
        </div>
        <div className="p-6">
          <p className="text-sm text-[#6b7280] mb-4">
            Reset all progress for the current month. This will clear all checkmarks but keep your habits.
          </p>
          
          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Reset Current Month
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-medium text-red-700">
                Are you sure? This cannot be undone!
              </p>
              <div className="flex gap-3">
                <button
                  onClick={handleResetMonth}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Yes, Reset
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 px-4 py-2 bg-[#e5e7eb] text-[#2d3748] rounded-lg hover:bg-[#d1d5db] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>

      {/* Share Modal */}
      {showShareModal && shareStats && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2 sm:p-4"
          onClick={() => setShowShareModal(false)}
        >
          <div 
            className="bg-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[95vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-[#d9e2ec] px-4 sm:px-6 py-4 border-b border-[#b0b0b0] flex items-center justify-between sticky top-0 z-10">
              <div>
                <h2 className="text-lg font-bold text-[#2d3748]">Monthly Report</h2>
                <p className="text-sm text-[#6b7280]">
                  {shareStats.month} {shareStats.year}
                </p>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-white flex items-center justify-center text-[#2d3748] transition-colors"
                aria-label="Close modal"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Report Content */}
            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {/* Main Progress */}
              <div className="text-center py-4">
                <div className="text-6xl font-bold text-[#2d3748]">{shareStats.percentage}%</div>
                <div className="text-[#6b7280] mt-2 text-lg">
                  {shareStats.completed} of {shareStats.total} tasks completed
                </div>
                <div className="mt-4 bg-[#e5e7eb] rounded-full h-6 overflow-hidden max-w-md mx-auto shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-[#6b8cae] to-[#5a7a9a] transition-all rounded-full flex items-center justify-end pr-3 shadow-sm"
                    style={{ width: `${Math.max(shareStats.percentage, 5)}%` }}
                  >
                    {shareStats.percentage >= 12 && (
                      <span className="text-sm font-bold text-white">{shareStats.percentage}%</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Chart */}
              <div className="bg-white border border-[#e5e7eb] rounded-lg p-4">
                <h3 className="text-sm font-semibold text-[#2d3748] mb-4 text-center">Daily Completion Trend</h3>
                <div className="h-[200px] text-center text-[#6b7280] text-sm">
                  Chart will be displayed here
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#f0f9f0] border border-[#16a34a]/20 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-[#16a34a]">{shareStats.totalHabits}</div>
                  <div className="text-xs text-[#6b7280] mt-1">Habits</div>
                </div>
                <div className="bg-[#f0f7ff] border border-[#6b8cae]/20 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-[#6b8cae]">{shareStats.totalDays}</div>
                  <div className="text-xs text-[#6b7280] mt-1">Days</div>
                </div>
                <div className="bg-[#fef3f2] border border-[#dc2626]/20 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-[#dc2626]">
                    {shareStats.bestWeek ? `W${shareStats.bestWeek.week}` : '-'}
                  </div>
                  <div className="text-xs text-[#6b7280] mt-1">Best Week</div>
                </div>
                <div className="bg-[#f9fafb] border border-[#2d3748]/20 rounded-lg p-4 text-center">
                  <div className="text-3xl font-bold text-[#2d3748]">{shareStats.percentage}%</div>
                  <div className="text-xs text-[#6b7280] mt-1">Overall</div>
                </div>
              </div>

              {/* Best Habit */}
              {shareStats.bestHabit && (
                <div className="bg-[#f0f9f0] border border-[#16a34a]/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">🏆</span>
                    <span className="font-semibold text-[#16a34a]">Top Performer</span>
                  </div>
                  <div className="text-[#2d3748] text-lg">{shareStats.bestHabit.name}</div>
                  <div className="text-[#6b7280]">{shareStats.bestHabit.percentage}% completion</div>
                </div>
              )}

              {/* All Habits */}
              <div className="border border-[#e5e7eb] rounded-lg overflow-hidden">
                <div className="bg-[#f9fafb] px-4 py-3 font-semibold text-[#2d3748] text-sm border-b border-[#e5e7eb]">
                  All Habits Performance
                </div>
                <div className="divide-y divide-[#f3f4f6] max-h-64 overflow-y-auto">
                  {shareStats.habitStats.map((habit, i) => (
                    <div key={habit.name} className="px-4 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[#6b7280] text-sm w-5">{i + 1}.</span>
                        <span className="text-[#2d3748] text-sm truncate max-w-[200px]">{habit.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-20 bg-[#e5e7eb] rounded h-2">
                          <div
                            className={`h-full rounded transition-all ${habit.percentage === 100 ? 'bg-[#16a34a]' : 'bg-[#6b8cae]'}`}
                            style={{ width: `${habit.percentage}%` }}
                          />
                        </div>
                        <span className={`text-sm font-medium w-12 text-right ${habit.percentage === 100 ? 'text-[#16a34a]' : 'text-[#2d3748]'}`}>
                          {habit.percentage}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={copyToClipboard}
                  className="px-4 py-3 bg-[#e5e7eb] text-[#2d3748] rounded-lg hover:bg-[#d1d5db] transition-colors flex items-center justify-center gap-2"
                >
                  {copySuccess ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#16a34a]" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      <span className="text-[#16a34a]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                        <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                      </svg>
                      Copy Text
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    downloadAsImage();
                    setShowShareModal(false);
                  }}
                  className="px-4 py-3 bg-gradient-to-r from-[#6b8cae] to-[#5a7a9a] text-white rounded-lg hover:from-[#5a7a9a] hover:to-[#4a6d8c] transition-colors flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                  </svg>
                  Save Image
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
