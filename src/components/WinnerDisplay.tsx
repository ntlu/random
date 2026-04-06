'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Employee } from '@/hooks/useEmployeeData';
import { Award, Sparkles, X } from 'lucide-react';

interface Props {
    winner: Employee | null;
    show: boolean;
    onClose: () => void;
}

export const WinnerDisplay: React.FC<Props> = ({ winner, show, onClose }) => {
    useEffect(() => {
        if (show && winner) {
            const duration = 3 * 1000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

            const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

            const interval: any = setInterval(function () {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    return clearInterval(interval);
                }

                const particleCount = 50 * (timeLeft / duration);
                // since particles fall down, start a bit higher than random
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);

            return () => clearInterval(interval);
        }
    }, [show, winner]);

    if (!winner || !show) return (
        <div className="mt-8 opacity-20 flex flex-col items-center">
            <div className="w-48 h-12 bg-[var(--card-bg)] rounded-full" />
            <div className="mt-4 w-64 h-8 bg-[var(--card-bg)] rounded-full" />
        </div>
    );

    return (
        <div className="mt-8 flex flex-col items-center animate-in zoom-in duration-700">
            <div className="relative group">
                {/* Enhanced Glow backdrop */}
                <div className="absolute -inset-6 bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-600 rounded-[3rem] blur-2xl opacity-40 group-hover:opacity-60 transition duration-1000 group-hover:duration-200 animate-pulse" />

                <div className="relative bg-[var(--panel-bg)] border-2 border-yellow-500/40 rounded-[2.5rem] p-12 md:p-16 flex flex-col items-center min-w-[320px] md:min-w-[600px] text-center shadow-2xl overflow-hidden transition-colors duration-300">
                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 bg-[var(--card-bg)] hover:bg-[var(--card-bg)]/80 rounded-full border border-[var(--card-border)] text-[var(--text-dim)] hover:text-[var(--foreground)] transition-all active:scale-95 z-20"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    {/* Interior glow effect */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1 bg-gradient-to-r from-transparent via-yellow-400/50 to-transparent" />

                    <div className="flex items-center gap-3 mb-6">
                        <Award className="w-8 h-8 text-yellow-500 animate-bounce" />
                        <span className="text-yellow-500 font-black uppercase tracking-[0.4em] text-lg md:text-2xl">
                            Chúc mừng chiến thắng
                        </span>
                        <Sparkles className="w-8 h-8 text-yellow-500 animate-pulse" />
                    </div>

                    <h2 className="text-5xl md:text-[5rem] font-black text-[var(--foreground)] mb-4 leading-tight drop-shadow-[0_0_30px_rgba(255,255,255,0.2)] uppercase">
                        {winner.NAME_S}
                    </h2>

                    <div className="bg-yellow-500/10 px-6 py-2 rounded-full border border-yellow-500/20 mb-8">
                        <p className="text-2xl md:text-3xl font-mono text-yellow-500 font-bold tracking-widest">
                            {winner.EMPNO}
                        </p>
                    </div>

                    <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-8" />

                    <div className="flex flex-col gap-2 items-center">
                        <span className="text-[11px] text-[var(--text-dim)] uppercase font-black tracking-[0.5em]">Phòng ban</span>
                        <span className="text-lg md:text-xl text-[var(--foreground)] font-medium tracking-wide">
                            {winner.DEPT_NAME}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};
