'use client';

import React from 'react';
import { List } from 'react-window';
import { Employee } from '@/hooks/useEmployeeData';

interface Props {
    employees: Employee[];
}

// In v2, rowComponent receives props including index and style directly
// and any additional data passed via rowProps
interface RowProps {
    data: Employee[];
}

const EmployeeRow = ({ index, style, data }: { index: number; style: React.CSSProperties; data: Employee[] }) => {
    const employee = data[index];
    if (!employee) return null;

    return (
        <div
            style={style}
            className="flex flex-col justify-center px-4 border-b border-[var(--card-border)]/30 hover:bg-[var(--card-bg)]/80 transition-colors group cursor-default"
        >
            <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-yellow-500 group-hover:text-yellow-400">
                    {employee.EMPNO}
                </span>
                <span className="text-xs text-[var(--text-dim)] truncate max-w-[100px]">
                    {employee.DEPT_NAME}
                </span>
            </div>
            <div className="text-sm text-[var(--foreground)] font-medium truncate">
                {employee.NAME_S}
            </div>
        </div>
    );
};

export const EmployeeListPreview: React.FC<Props> = ({ employees }) => {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [height, setHeight] = React.useState(600);

    React.useLayoutEffect(() => {
        if (containerRef.current) {
            setHeight(containerRef.current.offsetHeight);
        }
    }, [employees.length]);

    const ListAny = List as any;

    return (
        <div className="h-full w-full bg-[var(--panel-bg)] rounded-xl border border-[var(--card-border)] overflow-hidden flex flex-col transition-colors duration-300">
            <div className="px-4 py-3 border-b border-[var(--card-border)] bg-[var(--card-bg)]">
                <h3 className="text-sm font-bold text-[var(--text-dim)] uppercase tracking-wider">
                    Danh sách nhân viên ({employees.length})
                </h3>
            </div>
            <div ref={containerRef} className="flex-1 overflow-hidden relative">
                {employees.length > 0 ? (
                    <ListAny
                        className="custom-scrollbar"
                        height={height}
                        rowCount={employees.length}
                        rowHeight={60}
                        width="100%"
                        rowComponent={EmployeeRow}
                        rowProps={{ data: employees }}
                    />
                ) : (
                    <div className="h-full flex items-center justify-center text-[var(--text-dim)] text-sm italic">
                        Không có nhân viên nào trong danh sách
                    </div>
                )}
            </div>
        </div>
    );
};
