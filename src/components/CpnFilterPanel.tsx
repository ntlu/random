'use client';

import React, { useState, useMemo } from 'react';
import { Users, Building2, CheckSquare, Square, Search, X } from 'lucide-react';
import { Employee, CpnFilterMode } from '@/hooks/useEmployeeData';

interface CpnFilterPanelProps {
    allEmployees: Employee[];
    filterMode: CpnFilterMode;
    onFilterModeChange: (mode: CpnFilterMode) => void;
    selectedDepts: string[];
    onSelectedDeptsChange: (depts: string[]) => void;
    selectedIndividualEmpNos: string[];
    onSelectedIndividualEmpNosChange: (empNos: string[]) => void;
    departments: { no: string; name: string }[];
    searchTerm: string;
    onSearchChange: (term: string) => void;
}

export function CpnFilterPanel({
    allEmployees,
    filterMode,
    onFilterModeChange,
    selectedDepts,
    onSelectedDeptsChange,
    selectedIndividualEmpNos,
    onSelectedIndividualEmpNosChange,
    departments,
    searchTerm,
    onSearchChange,
}: CpnFilterPanelProps) {
    const [deptSearch, setDeptSearch] = useState('');
    const [indSearch, setIndSearch] = useState('');

    const filteredDepts = useMemo(() => {
        if (!deptSearch.trim()) return departments;
        const term = deptSearch.toLowerCase();
        return departments.filter(d =>
            (d.name?.toLowerCase() || '').includes(term) ||
            (d.no?.toLowerCase() || '').includes(term)
        );
    }, [departments, deptSearch]);

    const filteredIndividuals = useMemo(() => {
        if (!indSearch.trim()) return [];
        const term = indSearch.toLowerCase();
        return allEmployees.filter(e =>
            (e.NAME_S?.toLowerCase() || '').includes(term) ||
            (e.EMPNO?.toLowerCase() || '').includes(term)
        ).slice(0, 50); // Limit to 50 for performance
    }, [allEmployees, indSearch]);

    const toggleDept = (deptNo: string) => {
        if (selectedDepts.includes(deptNo)) {
            onSelectedDeptsChange(selectedDepts.filter(no => no !== deptNo));
        } else {
            onSelectedDeptsChange([...selectedDepts, deptNo]);
        }
    };

    const toggleIndividual = (empNo: string) => {
        if (selectedIndividualEmpNos.includes(empNo)) {
            onSelectedIndividualEmpNosChange(selectedIndividualEmpNos.filter(no => no !== empNo));
        } else {
            onSelectedIndividualEmpNosChange([...selectedIndividualEmpNos, empNo]);
        }
    };

    return (
        <div className="flex flex-col h-full gap-4 transition-colors duration-300">
            {/* Sub-tabs for Filter Mode */}
            <div className="flex p-1 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl">
                <button
                    onClick={() => onFilterModeChange('all')}
                    className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-lg transition-all ${filterMode === 'all' ? 'bg-yellow-500 text-black' : 'text-[var(--text-dim)] hover:text-[var(--foreground)]'}`}
                >
                    <Users className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase">Tất cả</span>
                </button>
                <button
                    onClick={() => onFilterModeChange('dept')}
                    className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-lg transition-all ${filterMode === 'dept' ? 'bg-yellow-500 text-black' : 'text-[var(--text-dim)] hover:text-[var(--foreground)]'}`}
                >
                    <Building2 className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase">Bộ phận</span>
                </button>
                <button
                    onClick={() => onFilterModeChange('individual')}
                    className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-lg transition-all ${filterMode === 'individual' ? 'bg-yellow-500 text-black' : 'text-[var(--text-dim)] hover:text-[var(--foreground)]'}`}
                >
                    <CheckSquare className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase">Chọn tên</span>
                </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                {filterMode === 'all' && (
                    <div className="flex flex-col gap-3">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-dim)]" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm nhanh tên hoặc mã NV..."
                                value={searchTerm}
                                onChange={(e) => onSearchChange(e.target.value)}
                                className="w-full bg-[var(--input-bg)] border border-[var(--card-border)] rounded-lg pl-10 pr-4 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-yellow-500/50"
                            />
                            {searchTerm && (
                                <button onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <X className="w-3 h-3 text-[var(--text-dim)] hover:text-[var(--foreground)]" />
                                </button>
                            )}
                        </div>
                        <div className="flex flex-col items-center justify-center text-[var(--text-dim)] bg-[var(--card-bg)] border border-dashed border-[var(--card-border)] rounded-xl p-4 text-center">
                            <p className="text-xs font-semibold uppercase tracking-wider text-yellow-500/70 mb-1">Chế độ: Toàn công ty</p>
                            <p className="text-[10px] opacity-60">Toàn bộ {allEmployees.length} nhân viên sẽ được đưa vào vòng quay.</p>
                        </div>
                    </div>
                )}

                {filterMode === 'dept' && (
                    <div className="flex-1 flex flex-col gap-3 overflow-hidden">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-dim)]" />
                            <input
                                type="text"
                                placeholder="Tìm bộ phận..."
                                value={deptSearch}
                                onChange={(e) => setDeptSearch(e.target.value)}
                                className="w-full bg-[var(--input-bg)] border border-[var(--card-border)] rounded-lg pl-10 pr-4 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-yellow-500/50"
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                            {filteredDepts.map(dept => (
                                <button
                                    key={dept.no}
                                    onClick={() => toggleDept(dept.no)}
                                    className={`w-full flex items-center justify-between p-2 rounded-lg transition-all ${selectedDepts.includes(dept.no) ? 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-500' : 'bg-[var(--card-bg)] border border-transparent text-[var(--text-dim)] hover:bg-[var(--card-bg)]/80'}`}
                                >
                                    <div className="flex flex-col items-start truncate">
                                        <span className="text-xs font-bold truncate pr-2 text-[var(--foreground)]">{dept.name}</span>
                                        <span className="text-[9px] font-mono opacity-60">{dept.no}</span>
                                    </div>
                                    {selectedDepts.includes(dept.no) ? <CheckSquare className="w-4 h-4 shrink-0" /> : <Square className="w-4 h-4 shrink-0 opacity-20" />}
                                </button>
                            ))}
                        </div>

                        <div className="pt-2 border-t border-[var(--card-border)] flex items-center justify-between">
                            <span className="text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest">Đã chọn: {selectedDepts.length} bộ phận</span>
                            <button
                                onClick={() => onSelectedDeptsChange([])}
                                className="text-[10px] text-red-500 font-bold uppercase transition-all hover:text-red-400"
                            >
                                Xóa hết
                            </button>
                        </div>
                    </div>
                )}

                {filterMode === 'individual' && (
                    <div className="flex-1 flex flex-col gap-3 overflow-hidden">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-dim)]" />
                            <input
                                type="text"
                                placeholder="Tìm tên hoặc mã NV..."
                                value={indSearch}
                                onChange={(e) => setIndSearch(e.target.value)}
                                className="w-full bg-[var(--input-bg)] border border-[var(--card-border)] rounded-lg pl-10 pr-4 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-yellow-500/50"
                            />
                            {indSearch && (
                                <button onClick={() => setIndSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <X className="w-3 h-3 text-[var(--text-dim)] hover:text-[var(--foreground)]" />
                                </button>
                            )}
                        </div>

                        <div className="flex-1 flex flex-col gap-3 overflow-hidden">
                            {indSearch.trim() ? (
                                <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                                    <span className="text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest px-1">Kết quả tìm kiếm</span>
                                    {filteredIndividuals.map(emp => (
                                        <button
                                            key={emp.EMPNO}
                                            onClick={() => toggleIndividual(emp.EMPNO)}
                                            className={`w-full flex items-center justify-between p-2 rounded-lg transition-all ${selectedIndividualEmpNos.includes(emp.EMPNO) ? 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-500' : 'bg-[var(--card-bg)] border border-transparent text-[var(--text-dim)] hover:bg-[var(--card-bg)]/80'}`}
                                        >
                                            <div className="flex flex-col items-start truncate">
                                                <span className="text-xs font-bold truncate pr-2 text-[var(--foreground)]">{emp.NAME_S}</span>
                                                <span className="text-[9px] font-mono opacity-60">{emp.EMPNO} • {emp.DEPT_NAME}</span>
                                            </div>
                                            {selectedIndividualEmpNos.includes(emp.EMPNO) ? <CheckSquare className="w-4 h-4 shrink-0" /> : <Square className="w-4 h-4 shrink-0 opacity-20" />}
                                        </button>
                                    ))}
                                    {filteredIndividuals.length === 0 && (
                                        <div className="p-4 text-center text-xs text-[var(--text-dim)]">Không tìm thấy nhân viên nào</div>
                                    )}
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col gap-2 overflow-hidden">
                                    <span className="text-[10px] text-[var(--text-dim)] uppercase font-bold tracking-widest px-1">Đã chọn ({selectedIndividualEmpNos.length})</span>
                                    <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                                        {selectedIndividualEmpNos.length === 0 ? (
                                            <div className="h-full flex items-center justify-center text-[var(--text-dim)] text-xs italic text-center p-4">
                                                Tìm và chọn nhân viên để thêm vào danh sách quay thưởng
                                            </div>
                                        ) : (
                                            selectedIndividualEmpNos.map(empNo => {
                                                const emp = allEmployees.find(e => e.EMPNO === empNo);
                                                return emp ? (
                                                    <div key={empNo} className="w-full flex items-center justify-between p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 group">
                                                        <div className="flex flex-col items-start truncate">
                                                            <span className="text-xs font-bold truncate pr-2">{emp.NAME_S}</span>
                                                            <span className="text-[9px] font-mono opacity-60">{emp.EMPNO}</span>
                                                        </div>
                                                        <button onClick={() => toggleIndividual(empNo)} className="p-1 hover:text-red-500 transition-colors">
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                ) : null;
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="pt-2 border-t border-[var(--card-border)] flex items-center justify-between">
                            <button
                                onClick={() => onSelectedIndividualEmpNosChange([])}
                                className="text-[10px] text-red-500 font-bold uppercase transition-all hover:text-red-400"
                            >
                                Xóa tất cả
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div >
    );
}
