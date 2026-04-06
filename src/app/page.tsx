'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useEmployeeData } from '@/hooks/useEmployeeData';
import { EmployeeListPreview } from '@/components/EmployeeListPreview';
import { RollingAnimation } from '@/components/RollingAnimation';
import { WinnerDisplay } from '@/components/WinnerDisplay';
import { SearchPanel } from '@/components/SearchPanel';
import { WinnerHistory } from '@/components/WinnerHistory';
import { WinnerAnnouncementDialog } from '@/components/WinnerAnnouncementDialog';
import { ConfigurationPanel } from '@/components/ConfigurationPanel';
import { CpnFilterPanel } from '@/components/CpnFilterPanel';
import { Play, RotateCcw, Trophy, Users, Search as SearchIcon, History, Megaphone, Building2, Settings2, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export default function LuckyDrawPage() {
  const {
    mode,
    setMode,
    allEmployees, // full list for search
    activePool, // filtered list for draw
    remainingPool,
    winners,
    loading,
    error,
    selectWinner,
    removeWinner,
    resetLottery,
    previewList,
    customItems,
    addCustomItem,
    removeCustomItem,
    cpnFilterMode,
    setCpnFilterMode,
    selectedDepts,
    setSelectedDepts,
    selectedIndividualEmpNos,
    setSelectedIndividualEmpNos,
    departments
  } = useEmployeeData();

  const [isRolling, setIsRolling] = useState(false);
  const [currentWinner, setCurrentWinner] = useState<any>(null);
  const [showWinner, setShowWinner] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const filteredPool = useMemo(() => {
    if (!searchTerm.trim()) return remainingPool;
    const term = searchTerm.toLowerCase();
    return remainingPool.filter(
      (e) =>
        e.EMPNO.toLowerCase().includes(term) ||
        e.NAME_S.toLowerCase().includes(term)
    );
  }, [remainingPool, searchTerm]);

  const startDraw = useCallback(() => {
    if (isRolling || remainingPool.length === 0) return;

    setIsRolling(true);
    setShowWinner(false);

    // Pick winner immediately but Wait for animation
    const randomIndex = Math.floor(Math.random() * remainingPool.length);
    const winner = remainingPool[randomIndex];
    setCurrentWinner(winner);
  }, [isRolling, remainingPool]);

  const handleAnimationFinish = useCallback(() => {
    setIsRolling(false);
    setShowWinner(true);
    if (currentWinner) {
      selectWinner(currentWinner);
    }
  }, [currentWinner, selectWinner]);

  const handleReset = useCallback(() => {
    if (confirm('Bạn có chắc chắn muốn làm mới vòng quay và xóa tất cả người trúng thưởng không?')) {
      resetLottery();
      setCurrentWinner(null);
      setShowWinner(false);
      setIsRolling(false);
    }
  }, [resetLottery]);

  // Keyboard shortcut: Space to Start
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isRolling) {
        // Prevent scroll
        e.preventDefault();
        startDraw();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRolling, startDraw]);

  if (loading) {
    return (
      <div className="h-screen w-full bg-[var(--background)] flex flex-col items-center justify-center gap-4">
        <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-yellow-500 font-bold animate-pulse tracking-widest uppercase">ĐANG KHỞI TẠO...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen w-full bg-[var(--background)] flex items-center justify-center p-8">
        <div className="bg-red-500/10 border border-red-500/50 rounded-2xl p-8 max-w-md text-center">
          <h2 className="text-red-500 text-2xl font-bold mb-4">Lỗi tải dữ liệu</h2>
          <p className="text-[var(--text-dim)] mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="h-screen w-full bg-[var(--background)] text-[var(--foreground)] overflow-hidden flex flex-col font-sans transition-colors duration-300">
      {/* Header */}
      <header className="h-16 border-b border-[var(--card-border)] flex items-center justify-between px-8 bg-[var(--background)]/50 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-yellow-500 rounded-lg shadow-[0_0_15px_rgba(234,179,8,0.4)]">
            <Trophy className="w-5 h-5 text-black" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-[var(--foreground)]">VG Quay may mắn</h1>
            <p className="text-[10px] text-[var(--text-dim)] font-bold uppercase tracking-[0.2em] -mt-1">Ứng dụng nội bộ</p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl p-1">
          <button
            onClick={() => setMode('company')}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all
              ${mode === 'company'
                ? 'bg-yellow-500 text-black shadow-lg'
                : 'text-gray-500 hover:text-gray-300'
              }
            `}
          >
            <Building2 className="w-4 h-4" />
            <span>Công ty (CPN)</span>
          </button>
          <button
            onClick={() => setMode('custom')}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all
              ${mode === 'custom'
                ? 'bg-yellow-500 text-black shadow-lg'
                : 'text-gray-500 hover:text-gray-300'
              }
            `}
          >
            <Settings2 className="w-4 h-4" />
            <span>Cấu hình (CONFIG)</span>
          </button>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest">
              {mode === 'company' ? 'Tổng số nhân viên' : 'Tổng số mục'}
            </span>
            <span className="text-sm font-mono text-[var(--foreground)]">{activePool.length.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest">
              {mode === 'company' ? 'Nhân viên còn lại' : 'Mục còn lại'}
            </span>
            <span className="text-sm font-mono text-yellow-500">{remainingPool.length.toLocaleString()}</span>
          </div>
          <button
            onClick={toggleTheme}
            className="p-2 border border-[var(--card-border)] rounded-xl bg-[var(--card-bg)] text-[var(--foreground)] hover:bg-[var(--card-bg)]/80 transition-all ml-2"
            title={theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}
          >
            {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="flex-1 flex overflow-hidden p-6 gap-6">
        <section className="w-80 flex flex-col gap-6 shrink-0">
          {mode === 'company' ? (
            <div className="flex-1 flex flex-col gap-6 overflow-hidden">
              <div className="flex-none">
                <CpnFilterPanel
                  allEmployees={allEmployees}
                  filterMode={cpnFilterMode}
                  onFilterModeChange={setCpnFilterMode}
                  selectedDepts={selectedDepts}
                  onSelectedDeptsChange={setSelectedDepts}
                  selectedIndividualEmpNos={selectedIndividualEmpNos}
                  onSelectedIndividualEmpNosChange={setSelectedIndividualEmpNos}
                  departments={departments}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                />
              </div>

              <div className="flex-1 flex flex-col gap-3 overflow-hidden border-t border-white/5 pt-6">
                <div className="flex items-center gap-2 text-gray-400 px-1">
                  <Users className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-widest">Danh sách khả dụng ({remainingPool.length})</span>
                </div>
                <EmployeeListPreview employees={filteredPool} />
              </div>
            </div>
          ) : (
            <ConfigurationPanel
              customItems={customItems}
              onAddItem={addCustomItem}
              onRemoveItem={removeCustomItem}
            />
          )}
        </section>

        {/* Center Panel: Animation & Interaction */}
        <section className="flex-1 flex flex-col items-center justify-center gap-18 relative">
          {/* Neon Grid Background Effect */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)] pointer-events-none" />

          <RollingAnimation
            isRolling={isRolling}
            pool={remainingPool}
            winner={currentWinner}
            onFinish={handleAnimationFinish}
          />

          <WinnerDisplay
            winner={currentWinner}
            show={showWinner}
            onClose={() => setShowWinner(false)}
          />

          <div className="flex items-center gap-4 mt-4 z-10">
            <button
              onClick={startDraw}
              disabled={isRolling || remainingPool.length === 0}
              className={`
                 group relative px-12 py-4 rounded-full font-black text-lg uppercase tracking-widest transition-all duration-300
                 ${isRolling || remainingPool.length === 0
                  ? 'bg-gray-800 text-gray-600 cursor-not-allowed border-transparent'
                  : 'bg-yellow-500 text-black hover:bg-yellow-400 shadow-[0_0_30px_rgba(234,179,8,0.3)] hover:shadow-[0_0_50px_rgba(234,179,8,0.5)] border-t border-white/20 active:scale-95'
                }
               `}
            >
              <div className="flex items-center gap-3">
                <Play className={`w-6 h-6 ${isRolling ? 'animate-pulse' : ''}`} />
                <span>{isRolling ? 'ĐANG QUAY...' : 'BẮT ĐẦU QUAY'}</span>
              </div>
            </button>

            <button
              onClick={handleReset}
              className="p-4 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all active:scale-90"
              title="Reset Table"
            >
              <RotateCcw className="w-6 h-6" />
            </button>
          </div>

          <p className="text-[10px] text-[var(--text-dim)] uppercase tracking-[0.3em] mt-2 font-bold select-none">
            Nhấn <span className="text-[var(--foreground)]">SPACE</span> để bắt đầu quay
          </p>
        </section>

        {/* Right Panel: Search & History */}
        <section className="w-80 flex flex-col gap-6 shrink-0">

          <div className="flex-1 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2 text-gray-400">
                <History className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-widest">Lịch sử trúng thưởng</span>
              </div>
              <button
                onClick={() => setIsAnnouncementOpen(true)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 hover:bg-yellow-500/20 transition-all text-[10px] font-bold uppercase tracking-wider"
              >
                <Megaphone className="w-3 h-3" />
                <span>Công bố</span>
              </button>
            </div>
            <WinnerHistory
              winners={winners}
              onRemove={removeWinner}
              onReset={resetLottery}
            />
          </div>
        </section>
      </div>

      {/* Footer / Status Bar */}
      <footer className="h-8 border-t border-[var(--card-border)] bg-[var(--panel-bg)] flex items-center justify-between px-6 text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest transition-colors duration-300">
        <div>Hệ thống sẵn sàng • {remainingPool.length} Cơ hội</div>
        <div className="flex items-center gap-4">
          <span>Đã tìm thấy {allEmployees.length - remainingPool.length} người may mắn</span>
          <span className="w-1 h-1 bg-green-500 rounded-full animate-pulse" />
          <span className="text-green-500/80">Kết nối trực tiếp</span>
        </div>
      </footer>
      <WinnerAnnouncementDialog
        isOpen={isAnnouncementOpen}
        onClose={() => setIsAnnouncementOpen(false)}
        winners={winners}
      />
    </main>
  );
}
