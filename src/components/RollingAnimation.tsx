'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Employee } from '@/hooks/useEmployeeData';

interface Props {
    isRolling: boolean;
    pool: Employee[];
    winner: Employee | null;
    onFinish: () => void;
}

export const RollingAnimation: React.FC<Props> = ({ isRolling, pool, winner, onFinish }) => {
    const [displayWinner, setDisplayWinner] = useState<Employee | null>(null);
    const [rollingItems, setRollingItems] = useState<Employee[]>([]);
    const [isAnimating, setIsAnimating] = useState(false);

    const duration = 10000; // 4 seconds
    const itemCount = 400; // Number of items in the scroll strip
    const itemHeight = 96; // h-24 in Tailwind is 96px
    const containerHeight = 192; // h-48 in Tailwind is 192px
    const centerOffset = (containerHeight - itemHeight) / 2; // 48px to center the item

    // Prepare the rolling strip when animation starts
    useEffect(() => {
        if (isRolling && winner && pool.length > 0) {
            // Create a strip of random participants
            const strip: Employee[] = [];

            for (let i = 0; i < itemCount - 1; i++) {
                const randomIndex = Math.floor(Math.random() * pool.length);
                strip.push(pool[randomIndex]);
            }
            // Put the actual winner at the very end
            strip.push(winner);

            setRollingItems(strip);

            // Small delay to ensure items are rendered before animation starts
            const startTimer = setTimeout(() => {
                setIsAnimating(true);
            }, 50);

            // Set a timer to finish the animation
            const finishTimer = setTimeout(() => {
                setIsAnimating(false);
                setDisplayWinner(winner);
                onFinish();
                // Clear rolling items only after some time or on next start
            }, duration + 50);

            return () => {
                clearTimeout(startTimer);
                clearTimeout(finishTimer);
            };
        } else if (!isRolling) {
            setIsAnimating(false);
            if (winner) {
                setDisplayWinner(winner);
            } else {
                setDisplayWinner(null);
                setRollingItems([]);
            }
        }
    }, [isRolling, winner, pool, onFinish]);

    return (
        <div className="relative w-full h-48 max-w-5xl bg-[var(--background)] dark:bg-[#080808] border-y border-yellow-500/20 overflow-hidden shadow-[inset_0_0_100px_rgba(0,0,0,0.1)] dark:shadow-[inset_0_0_100px_rgba(0,0,0,0.9)] group rounded-xl transition-colors duration-300">
            {/* Slot Machine Container / Glass Effect Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                {/* Center Highlight Frame */}
                <div className="w-full h-24 border-y-2 border-yellow-500/40 bg-gradient-to-r from-transparent via-yellow-500/5 to-transparent relative">
                    {/* Glowing corners */}
                    <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,1)]" />
                    <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,1)]" />
                    <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,1)]" />
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,1)]" />
                </div>
            </div>

            {/* Scrolling Tape */}
            <div
                className="w-full translate-gpu"
                style={{
                    transform: (isAnimating || (displayWinner && !isRolling && rollingItems.length > 0))
                        ? `translateY(-${(itemCount - 1) * itemHeight - centerOffset}px)`
                        : `translateY(${centerOffset}px)`,
                    // Use cubic-bezier for a smooth "slot machine" ease-out
                    transition: isAnimating
                        ? `transform ${duration}ms cubic-bezier(0.1, 0, 0.1, 1)`
                        : 'none'
                }}
            >
                {rollingItems.length > 0 ? (
                    rollingItems.map((emp, idx) => (
                        <div
                            key={`${emp.EMPNO}-${idx}`}
                            className="h-24 flex flex-col items-center justify-center text-center transition-all duration-500"
                            style={{
                                opacity: (isAnimating || (!isRolling && displayWinner))
                                    ? (idx === itemCount - 1 ? 1 : 0.15)
                                    : (idx === 0 ? 1 : 0.15),
                                filter: isAnimating && idx !== itemCount - 1 ? 'blur(2px)' : 'none',
                                scale: (isAnimating || (!isRolling && displayWinner))
                                    ? (idx === itemCount - 1 ? 1.15 : 0.85)
                                    : (idx === 0 ? 1.15 : 0.85),
                            }}
                        >
                            <div className="text-yellow-500/60 font-mono text-xs tracking-[0.3em] mb-1">{emp.EMPNO}</div>
                            <div className="text-[var(--foreground)] text-3xl md:text-6xl font-black uppercase tracking-tight drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                                {emp.NAME_S}
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="h-24 flex flex-col items-center justify-center text-center">
                        <div className="text-yellow-500/60 font-mono text-xs tracking-[0.3em] mb-1">
                            {displayWinner ? displayWinner.EMPNO : '---'}
                        </div>
                        <div className="text-[var(--foreground)] text-3xl md:text-6xl font-black uppercase tracking-tight">
                            {displayWinner ? displayWinner.NAME_S : 'SẴN SÀNG?'}
                        </div>
                    </div>
                )}
            </div>

            {/* Depth Overlays */}
            <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[var(--background)] to-transparent z-10 pointer-events-none" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[var(--background)] to-transparent z-10 pointer-events-none" />

            {/* Scanline Effect */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[size:100%_4px,3px_100%] pointer-events-none z-30 opacity-10" />
        </div>
    );
};
