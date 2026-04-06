'use client';

import React from 'react';
import { Employee } from '@/hooks/useEmployeeData';
import { Trash2, RotateCcw } from 'lucide-react';
import dayjs from 'dayjs';

interface Props {
    winners: (Employee & { timestamp: number })[];
    onRemove: (empNo: string) => void;
    onReset: () => void;
}

export const WinnerHistory: React.FC<Props> = ({ winners, onRemove, onReset }) => {
    return (
        <div className="flex flex-col h-full bg-[var(--panel-bg)] rounded-xl border border-[var(--card-border)] overflow-hidden transition-colors duration-300">
            <div className="px-4 py-3 border-b border-[var(--card-border)] bg-[var(--card-bg)] flex justify-between items-center transition-colors">
                <h3 className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider text-green-500">
                    Lịch sử trúng thưởng ({winners.length})
                </h3>
                {winners.length > 0 && (
                    <button
                        onClick={onReset}
                        className="p-1.5 hover:bg-red-500/10 text-[var(--text-dim)] hover:text-red-500 rounded-lg transition-all group"
                        title="Làm mới tất cả"
                    >
                        <RotateCcw className="w-4 h-4 group-hover:rotate-[-45deg] transition-transform" />
                    </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto px-2 py-2 space-y-2 custom-scrollbar">
                {winners.length > 0 ? (
                    winners.map((winner) => (
                        <div
                            key={winner.EMPNO + winner.timestamp}
                            className="group bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg p-3 relative hover:border-green-500/30 transition-all"
                        >
                            <div className="flex justify-between items-start mb-1">
                                <span className="text-xs font-mono text-green-500 font-bold">
                                    {winner.EMPNO}
                                </span>
                                <span className="text-[10px] text-[var(--text-dim)]">
                                    {dayjs(winner.timestamp).format('HH:mm:ss')}
                                </span>
                            </div>
                            <div className="text-sm font-semibold text-[var(--foreground)]">
                                {winner.NAME_S}
                            </div>
                            <div className="text-[10px] text-[var(--text-dim)] truncate">
                                {winner.DEPT_NAME}
                            </div>

                            <button
                                onClick={() => onRemove(winner.EMPNO)}
                                className="absolute right-2 bottom-2 p-1 opacity-0 group-hover:opacity-100 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded transition-all"
                            >
                                <Trash2 className="w-3 h-3" />
                            </button>
                        </div>
                    ))
                ) : (
                    <div className="h-40 flex items-center justify-center text-[var(--text-dim)] text-sm italic text-center px-4">
                        Đang chờ người may mắn đầu tiên...
                    </div>
                )}
            </div>
        </div>
    );
};
