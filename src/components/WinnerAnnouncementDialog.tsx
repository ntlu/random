'use client';

import React, { useEffect } from 'react';
import { Employee } from '@/hooks/useEmployeeData';
import { Trophy, Medal, Star, X, Users, History } from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    winners: Employee[];
}

export const WinnerAnnouncementDialog: React.FC<Props> = ({ isOpen, onClose, winners }) => {
    useEffect(() => {
        if (isOpen) {
            const duration = 3 * 1000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

            const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

            const interval: any = setInterval(function () {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    return clearInterval(interval);
                }

                const particleCount = 50 * (timeLeft / duration);
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);

            return () => clearInterval(interval);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const topThree = winners.slice(0, 3);
    const otherWinners = winners.slice(3);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 lg:p-8">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-xl animate-in fade-in duration-500"
                onClick={onClose}
            />

            {/* Content */}
            <div className="relative w-full max-w-8xl bg-[var(--panel-bg)] border border-[var(--card-border)] rounded-[2.5rem] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.2)] dark:shadow-[0_0_100px_rgba(0,0,0,0.5)] flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-500">

                {/* Header */}
                <div className="absolute top-8 right-8 z-10">
                    <button
                        onClick={onClose}
                        className="p-3 bg-[var(--card-bg)] hover:bg-[var(--card-bg)]/80 rounded-full border border-[var(--card-border)] text-[var(--text-dim)] hover:text-[var(--foreground)] transition-all active:scale-95"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-8 pt-8">
                    <div className="text-center mb-12">

                        <h2 className="text-5xl sm:text-7xl font-black text-[var(--foreground)] tracking-tight mb-2">Xin chúc mừng</h2>
                    </div>

                    {/* Podium for Top 3 */}
                    {topThree.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end mb-16 px-4">

                            {/* 2nd Place */}
                            {topThree[1] && (
                                <div className="order-2 md:order-1 flex flex-col items-center animate-in slide-in-from-bottom-10 duration-700 delay-200">
                                    <div className="relative group mb-4">
                                        <div className="absolute inset-0 bg-slate-400 blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                        <div className="relative w-40 h-40 rounded-3xl bg-slate-400/10 border-2 border-slate-400/30 flex items-center justify-center p-6 mb-4 overflow-hidden">
                                            <Medal className="w-20 h-20 text-slate-300 drop-shadow-[0_0_15px_rgba(148,163,184,0.5)]" />
                                            <div className="absolute bottom-0 inset-x-0 bg-slate-400/20 py-1 text-center border-t border-slate-400/30">
                                                <span className="text-[10px] font-black text-slate-300 uppercase italic">Giải Nhì</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs font-mono text-slate-400 mb-1">{topThree[1].EMPNO}</div>
                                        <div className="text-3xl font-bold text-white mb-1">{topThree[1].NAME_S}</div>
                                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">{topThree[1].DEPT_NAME}</div>
                                    </div>
                                </div>
                            )}

                            {/* 1st Place */}
                            {topThree[0] && (
                                <div className="order-1 md:order-2 flex flex-col items-center animate-in slide-in-from-bottom-10 duration-700">
                                    <div className="relative group mb-6">
                                        <div className="absolute inset-0 bg-yellow-500 blur-3xl opacity-30 group-hover:opacity-50 transition-opacity animate-pulse" />
                                        <div className="relative w-60 h-60 rounded-[2.5rem] bg-yellow-500/10 border-4 border-yellow-500/40 flex items-center justify-center p-8 mb-4 overflow-hidden shadow-[0_0_50px_rgba(234,179,8,0.2)]">
                                            <Trophy className="w-32 h-32 text-yellow-500 drop-shadow-[0_0_20px_rgba(234,179,8,0.6)]" />
                                            <div className="absolute bottom-0 inset-x-0 bg-yellow-500/20 py-2 text-center border-t border-yellow-500/30">
                                                <span className="text-xs font-black text-yellow-500 uppercase italic tracking-widest">Giải Nhất</span>
                                            </div>
                                        </div>
                                        <div className="absolute -top-4 -right-4 bg-yellow-500 text-black w-10 h-10 rounded-full flex items-center justify-center shadow-lg border-4 border-[#0a0a0a] animate-bounce">
                                            <Star className="w-5 h-5 fill-current" />
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-sm font-mono text-yellow-500 mb-1">{topThree[0].EMPNO}</div>
                                        <div className="text-5xl font-black text-[var(--foreground)] mb-2">{topThree[0].NAME_S}</div>
                                        <div className="text-xs uppercase font-bold text-gray-400 tracking-widest">{topThree[0].DEPT_NAME}</div>
                                    </div>
                                </div>
                            )}

                            {/* 3rd Place */}
                            {topThree[2] && (
                                <div className="order-3 md:order-3 flex flex-col items-center animate-in slide-in-from-bottom-10 duration-700 delay-400">
                                    <div className="relative group mb-4">
                                        <div className="absolute inset-0 bg-amber-600 blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
                                        <div className="relative w-40 h-40 rounded-3xl bg-amber-600/10 border-2 border-amber-600/30 flex items-center justify-center p-6 mb-4 overflow-hidden">
                                            <Medal className="w-20 h-20 text-amber-500 drop-shadow-[0_0_15px_rgba(217,119,6,0.5)]" />
                                            <div className="absolute bottom-0 inset-x-0 bg-amber-600/20 py-1 text-center border-t border-amber-600/30">
                                                <span className="text-[10px] font-black text-amber-600 uppercase italic">Giải Ba</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs font-mono text-amber-600 mb-1">{topThree[2].EMPNO}</div>
                                        <div className="text-3xl font-bold text-white mb-1">{topThree[2].NAME_S}</div>
                                        <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">{topThree[2].DEPT_NAME}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Other Winners List */}
                    {otherWinners.length > 0 && (
                        <div className="max-w-full mx-auto mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
                            <div className="flex items-center gap-3 text-[var(--text-dim)] mb-6 px-4">
                                <Users className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-widest">Danh sách trúng thưởng bổ sung</span>
                                <div className="flex-1 h-px bg-[var(--card-border)]" />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-4">
                                {otherWinners.map((emp, index) => (
                                    <div
                                        key={emp.EMPNO}
                                        className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl p-4 flex items-center gap-4 group hover:bg-[var(--card-bg)]/80 transition-all"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-[var(--card-bg)] flex items-center justify-center text-[var(--text-dim)] font-bold text-sm border border-[var(--card-border)] group-hover:border-[var(--card-border)]/50">
                                            {index + 4}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-[10px] font-mono text-[var(--text-dim)]">{emp.EMPNO}</div>
                                            <div className="text-sm font-bold text-[var(--foreground)] truncate">{emp.NAME_S}</div>
                                            <div className="text-[9px] uppercase font-bold text-[var(--text-dim)]/60 truncate">{emp.DEPT_NAME}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {winners.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20 text-[var(--text-dim)] border-2 border-dashed border-[var(--card-border)] rounded-3xl mx-4">
                            <History className="w-16 h-16 mb-4 opacity-20" />
                            <p className="text-lg font-medium italic">Chưa có người trúng thưởng nào được ghi nhận</p>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="p-8 border-t border-[var(--card-border)] bg-[var(--card-bg)]/40 flex items-center justify-center gap-4">
                    <button
                        onClick={onClose}
                        className="px-8 py-3 bg-[var(--card-bg)] hover:bg-[var(--card-bg)]/80 text-[var(--foreground)] font-bold rounded-2xl border border-[var(--card-border)] transition-all active:scale-95"
                    >
                        Đóng danh sách
                    </button>
                </div>
            </div>
        </div>
    );
};
