'use client';

import React, { useState, useEffect, useRef } from 'react';
import debounce from 'lodash/debounce';
import { Employee } from '@/hooks/useEmployeeData';
import { Search, X } from 'lucide-react';

interface Props {
    employees: Employee[];
    searchTerm: string;
    onSearchChange: (term: string) => void;
}

export const SearchPanel: React.FC<Props> = ({ employees, searchTerm, onSearchChange }) => {
    const [results, setResults] = useState<Employee[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleSearch = useRef(
        debounce((term: string) => {
            if (!term.trim()) {
                setResults([]);
                setIsOpen(false);
                return;
            }

            const filtered = employees.filter(
                (e) =>
                    e.EMPNO.toLowerCase().includes(term.toLowerCase()) ||
                    e.NAME_S.toLowerCase().includes(term.toLowerCase())
            ).slice(0, 10); // Limit results for performance

            setResults(filtered);
            setIsOpen(true);
        }, 300)
    ).current;

    useEffect(() => {
        handleSearch(searchTerm);
    }, [searchTerm, handleSearch]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const highlightText = (text: string, highlight: string) => {
        if (!highlight.trim()) return text;
        const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
        return (
            <span>
                {parts.map((part, i) =>
                    part.toLowerCase() === highlight.toLowerCase() ? (
                        <span key={i} className="text-yellow-400 font-bold bg-yellow-400/20">
                            {part}
                        </span>
                    ) : (
                        part
                    )
                )}
            </span>
        );
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-dim)] group-focus-within:text-yellow-500 transition-colors" />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Tìm kiếm theo mã số hoặc tên..."
                    className="w-full bg-[var(--input-bg)] border border-[var(--card-border)] rounded-lg py-2.5 pl-10 pr-10 text-sm text-[var(--foreground)] placeholder:text-[var(--text-dim)] focus:outline-none focus:ring-2 focus:ring-yellow-500/50 focus:border-yellow-500/50 transition-all"
                />
                {searchTerm && (
                    <button
                        onClick={() => onSearchChange('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 hover:bg-white/10 rounded-full transition-colors"
                    >
                        <X className="w-3.5 h-3.5 text-[var(--text-dim)] hover:text-[var(--foreground)]" />
                    </button>
                )}
            </div>

            {isOpen && (
                <div className="absolute top-full mt-2 w-full bg-[var(--panel-bg)] border border-[var(--card-border)] rounded-xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl">
                    {results.length > 0 ? (
                        <div className="max-h-[300px] overflow-y-auto">
                            {results.map((emp) => (
                                <div
                                    key={emp.EMPNO}
                                    className="px-4 py-3 border-b border-[var(--card-border)]/30 hover:bg-[var(--card-bg)]/80 cursor-pointer transition-colors"
                                >
                                    <div className="flex justify-between items-center mb-0.5">
                                        <span className="text-xs font-mono text-yellow-500/80">
                                            {highlightText(emp.EMPNO, searchTerm)}
                                        </span>
                                        <span className="text-[10px] text-[var(--text-dim)] uppercase tracking-tighter">
                                            {emp.DEPT_NAME}
                                        </span>
                                    </div>
                                    <div className="text-sm font-medium text-[var(--foreground)]">
                                        {highlightText(emp.NAME_S, searchTerm)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="px-4 py-8 text-center text-[var(--text-dim)] text-sm italic">
                            Không tìm thấy kết quả cho "{searchTerm}"
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
