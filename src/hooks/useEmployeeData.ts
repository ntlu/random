'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import backend from '@/lib/axios';

export interface Employee {
    EMPNO: string;
    NAME_S: string;
    DEPT_NO: string;
    DEPT_NAME: string;
}

export type DrawMode = 'company' | 'custom';
export type CpnFilterMode = 'all' | 'dept' | 'individual';

export function useEmployeeData() {
    const [mode, setMode] = useState<DrawMode>('company');
    const [cpnFilterMode, setCpnFilterMode] = useState<CpnFilterMode>('all');

    // Selection for CPN Filters
    const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
    const [selectedIndividualEmpNos, setSelectedIndividualEmpNos] = useState<string[]>([]);

    // Company Data
    const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
    const [remainingPool, setRemainingPool] = useState<Employee[]>([]);
    const [winners, setWinners] = useState<(Employee & { timestamp: number })[]>([]);

    // Custom Data
    const [customItems, setCustomItems] = useState<Employee[]>([]);
    const [customRemainingPool, setCustomRemainingPool] = useState<Employee[]>([]);
    const [customWinners, setCustomWinners] = useState<(Employee & { timestamp: number })[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Initialize custom items from localStorage
    useEffect(() => {
        const saved = localStorage.getItem('custom_random_items');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                setCustomItems(parsed);
                setCustomRemainingPool(parsed);
            } catch (e) {
                console.error('Failed to parse saved custom items');
            }
        }

        const savedWinners = localStorage.getItem('custom_random_winners');
        if (savedWinners) {
            try {
                setCustomWinners(JSON.parse(savedWinners));
            } catch (e) {
                console.error('Failed to parse saved custom winners');
            }
        }
    }, []);

    // Save custom items to localStorage
    useEffect(() => {
        localStorage.setItem('custom_random_items', JSON.stringify(customItems));
    }, [customItems]);

    useEffect(() => {
        localStorage.setItem('custom_random_winners', JSON.stringify(customWinners));
    }, [customWinners]);

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                // Using the existing axios instance which points to the base API
                const response: any = await backend.get('/emp/getEmployeeDmc');

                // Handle response format: { success: boolean, data: Employee[] }
                if (response && response.data) {
                    setAllEmployees(response.data);
                    setRemainingPool(response.data);
                } else {
                    throw new Error('Invalid data format received');
                }
            } catch (err: any) {
                console.error('Error fetching employees:', err);
                setError(err.message || 'Failed to fetch employee data');
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

    const selectWinner = useCallback((winner: Employee) => {
        if (mode === 'company') {
            setWinners((prev) => [{ ...winner, timestamp: Date.now() }, ...prev]);
            setRemainingPool((prev) => prev.filter((e) => e.EMPNO !== winner.EMPNO));
        } else {
            setCustomWinners((prev) => [{ ...winner, timestamp: Date.now() }, ...prev]);
            setCustomRemainingPool((prev) => prev.filter((e) => e.EMPNO !== winner.EMPNO));
        }
    }, [mode]);

    const removeWinner = useCallback((empNo: string) => {
        if (mode === 'company') {
            const winnerToRemove = winners.find((w) => w.EMPNO === empNo);
            if (winnerToRemove) {
                setWinners((prev) => prev.filter((w) => w.EMPNO !== empNo));
                setRemainingPool((prev) => {
                    if (prev.some((e) => e.EMPNO === empNo)) return prev;
                    return [...prev, { ...winnerToRemove }];
                });
            }
        } else {
            const winnerToRemove = customWinners.find((w) => w.EMPNO === empNo);
            if (winnerToRemove) {
                setCustomWinners((prev) => prev.filter((w) => w.EMPNO !== empNo));
                setCustomRemainingPool((prev) => {
                    if (prev.some((e) => e.EMPNO === empNo)) return prev;
                    return [...prev, { ...winnerToRemove }];
                });
            }
        }
    }, [mode, winners, customWinners]);

    const resetLottery = useCallback(() => {
        if (mode === 'company') {
            setWinners([]);
            setRemainingPool(allEmployees);
        } else {
            setCustomWinners([]);
            setCustomRemainingPool(customItems);
        }
    }, [mode, allEmployees, customItems]);

    const addCustomItem = useCallback((name: string) => {
        const newItem: Employee = {
            EMPNO: `CUSTOM_${Date.now()}`,
            NAME_S: name,
            DEPT_NO: 'CUSTOM',
            DEPT_NAME: 'Tự thêm'
        };
        setCustomItems(prev => [...prev, newItem]);
        setCustomRemainingPool(prev => [...prev, newItem]);
    }, []);

    const removeCustomItem = useCallback((empNo: string) => {
        setCustomItems(prev => prev.filter(i => i.EMPNO !== empNo));
        setCustomRemainingPool(prev => prev.filter(i => i.EMPNO !== empNo));
        setCustomWinners(prev => prev.filter(i => i.EMPNO !== empNo));
    }, []);

    // Unique Departments
    const departments = useMemo(() => {
        const deptMap = new Map<string, string>();
        allEmployees.forEach(e => {
            if (e.DEPT_NO) {
                deptMap.set(e.DEPT_NO, e.DEPT_NAME || 'Unknown Department');
            }
        });
        return Array.from(deptMap.entries()).map(([no, name]) => ({ no, name }));
    }, [allEmployees]);

    // Compute Base Pool for Company Mode based on filter
    const companyBasePool = useMemo(() => {
        if (cpnFilterMode === 'all') return allEmployees;
        if (cpnFilterMode === 'dept') {
            return allEmployees.filter(e => selectedDepts.includes(e.DEPT_NO));
        }
        if (cpnFilterMode === 'individual') {
            return allEmployees.filter(e => selectedIndividualEmpNos.includes(e.EMPNO));
        }
        return allEmployees;
    }, [cpnFilterMode, allEmployees, selectedDepts, selectedIndividualEmpNos]);

    // Recalculate remaining pool when base pool changes
    useEffect(() => {
        setRemainingPool(prev => {
            // Keep winners removed from the pool
            const winnerIds = new Set(winners.map(w => w.EMPNO));
            return companyBasePool.filter(e => !winnerIds.has(e.EMPNO));
        });
    }, [companyBasePool, winners]);

    const currentRemainingPool = mode === 'company' ? remainingPool : customRemainingPool;
    const currentWinners = mode === 'company' ? winners : customWinners;
    const currentAllItems = mode === 'company' ? companyBasePool : customItems;

    // Get a random subset for preview (200 items)
    const previewList = useMemo(() => {
        if (currentRemainingPool.length === 0) return [];
        // Shuffle and take 200
        return [...currentRemainingPool].sort(() => 0.5 - Math.random()).slice(0, 200);
    }, [currentRemainingPool]);

    return {
        mode,
        setMode,
        allEmployees: allEmployees, // Full list for searching
        activePool: currentAllItems, // Filtered list based on mode/filter
        remainingPool: currentRemainingPool,
        winners: currentWinners,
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
    };
}
