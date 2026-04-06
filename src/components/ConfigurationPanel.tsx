'use client';

import React, { useState } from 'react';
import { Plus, Trash2, ListChecks } from 'lucide-react';
import { Employee } from '@/hooks/useEmployeeData';

interface ConfigurationPanelProps {
    customItems: Employee[];
    onAddItem: (name: string) => void;
    onRemoveItem: (empNo: string) => void;
}

export function ConfigurationPanel({
    customItems,
    onAddItem,
    onRemoveItem,
}: ConfigurationPanelProps) {
    const [newItemName, setNewItemName] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (newItemName.trim()) {
            onAddItem(newItemName.trim());
            setNewItemName('');
        }
    };

    return (
        <div className="flex flex-col h-full gap-4 transition-colors duration-300">
            <div className="bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-4">
                <h3 className="text-sm font-bold text-yellow-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Thêm mục mới
                </h3>
                <form onSubmit={handleSubmit} className="flex gap-2">
                    <input
                        type="text"
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        placeholder="Nhập tên..."
                        className="flex-1 bg-[var(--input-bg)] border border-[var(--card-border)] rounded-lg px-4 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-yellow-500/50 transition-colors"
                    />
                    <button
                        type="submit"
                        disabled={!newItemName.trim()}
                        className="bg-yellow-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                    >
                        Thêm
                    </button>
                </form>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[var(--text-dim)] px-1">
                    <ListChecks className="w-4 h-4" />
                    <span className="text-xs font-bold uppercase tracking-widest">Danh sách đã thêm ({customItems.length})</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                    {customItems.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-[var(--text-dim)] border border-dashed border-[var(--card-border)] rounded-xl">
                            <p className="text-sm italic">Chưa có mục nào được thêm</p>
                        </div>
                    ) : (
                        customItems.map((item) => (
                            <div
                                key={item.EMPNO}
                                className="group flex items-center justify-between bg-[var(--card-bg)] border border-[var(--card-border)] rounded-lg p-3 hover:bg-[var(--card-bg)]/80 transition-all"
                            >
                                <div className="flex flex-col">
                                    <span className="text-sm font-medium text-[var(--foreground)]">{item.NAME_S}</span>
                                    <span className="text-[10px] text-[var(--text-dim)] font-mono italic">ID: {item.EMPNO.split('_')[1] || item.EMPNO}</span>
                                </div>
                                <button
                                    onClick={() => onRemoveItem(item.EMPNO)}
                                    className="p-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
