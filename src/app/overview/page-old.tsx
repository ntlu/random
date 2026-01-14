'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Box,
    Card,
    Typography,
    Grid,
    Paper,
    CircularProgress,
    IconButton,
    Button,
    Container,
} from '@mui/material';
import {
    ChevronLeft,
    ChevronRight,
    FileSignature,
    Wrench,
    Calendar as CalendarIcon,
    ChevronDown
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';
import { useTranslations, useLocale } from 'next-intl';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';

// Date picker imports
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';
import 'dayjs/locale/vi';
import 'dayjs/locale/zh-cn';

interface DailyData {
    name: string;
    date: string;
    count: number;
}

interface MaintenanceRow {
    id: number;
    asset_code: string;
    asset_name: string | Record<string, string>;
    last_maintenance_date: string | null;
    status: string;
}

interface RepairRow {
    asset_code: string;
    asset_name: string | Record<string, string>;
    created_at: string | null;
}

export default function OverviewPage() {
    const t = useTranslations();
    const locale = useLocale();

    const [isLoading, setIsLoading] = useState(true);
    const [maintenanceData, setMaintenanceData] = useState<MaintenanceRow[]>([]);
    const [repairData, setRepairData] = useState<RepairRow[]>([]);

    // Use dayjs for selected date (defaults to today)
    const [selectedDate, setSelectedDate] = useState<Dayjs>(dayjs());

    // Date picker dialog state
    const [showDatePicker, setShowDatePicker] = useState(false);
    const dateButtonRef = React.useRef<HTMLButtonElement>(null);

    // Week range based on selectedDate
    const weekDisplay = useMemo(() => {
        // Find Monday of the week containing selectedDate
        // explicitly find Monday:
        let monday = selectedDate.day() === 0 ? selectedDate.subtract(6, 'day') : selectedDate.day(1);
        monday = monday.startOf('day');

        const sunday = monday.add(6, 'day').endOf('day');

        return {
            start: monday,
            end: sunday,
            label: `${monday.format('YYYY/MM/DD')} — ${sunday.format('YYYY/MM/DD')}`
        };
    }, [selectedDate]);

    const fetchData = async () => {
        try {
            setIsLoading(true);
            const [mRes, rRes] = await Promise.all([
                backend.post<{ success: boolean; data: MaintenanceRow[] }>('/ems/getDataMaintenance', { search: '' }),
                backend.post<{ success: boolean; data: RepairRow[] }>('/ems/getRepairData', { search: '' })
            ]);

            // backend already returns the response data due to interceptor
            const mData = mRes as unknown as { success: boolean; data: MaintenanceRow[] };
            const rData = rRes as unknown as { success: boolean; data: RepairRow[] };

            if (mData?.success) setMaintenanceData(mData.data || []);
            if (rData?.success) setRepairData(rData.data || []);
        } catch (e) {
            console.error('Fetch overview data error:', e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const processWeeklyData = React.useCallback((rawData: (MaintenanceRow | RepairRow)[], dateField: string) => {
        const result: DailyData[] = [];
        for (let i = 0; i < 7; i++) {
            const date = weekDisplay.start.add(i, 'day');
            const dateStr = date.format('YYYY-MM-DD');
            const displayDate = date.format('MM/DD');

            const count = rawData.filter(item => {
                const val = (item as unknown as Record<string, unknown>)[dateField];
                const itemDate = val ? dayjs(val as string).format('YYYY-MM-DD') : null;
                return itemDate === dateStr;
            }).length;

            result.push({
                name: displayDate,
                date: dateStr,
                count: count
            });
        }
        return result;
    }, [weekDisplay.start]);

    const maintenanceChartData = useMemo(() => processWeeklyData(maintenanceData, 'last_maintenance_date'), [maintenanceData, processWeeklyData]);
    const repairChartData = useMemo(() => processWeeklyData(repairData, 'created_at'), [repairData, processWeeklyData]);

    const stats = useMemo(() => {
        const mTotal = maintenanceChartData.reduce((acc, curr) => acc + curr.count, 0);
        const rTotal = repairChartData.reduce((acc, curr) => acc + curr.count, 0);
        return {
            mTotal,
            rTotal,
            mAvg: (mTotal / 7).toFixed(1),
            rAvg: (rTotal / 7).toFixed(1)
        };
    }, [maintenanceChartData, repairChartData]);


    if (isLoading) {
        return (
            <PageLayout>
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                    <CircularProgress />
                </Box>
            </PageLayout>
        );
    }

    // Set dayjs locale
    const dayjsLocale = locale === 'vi' ? 'vi' : (locale === 'cn' ? 'zh-cn' : 'en');

    return (
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={dayjsLocale}>
            <PageLayout>
                <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: 'grey.50', minHeight: '100%' }}>
                    <Container maxWidth="xl" sx={{ px: 0 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4, flexWrap: 'wrap', gap: 2 }}>
                            <Box>
                                <Typography variant="h4" fontWeight={800} color="text.primary">
                                    {t('System Overview')}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {locale === 'cn' ? '监控每日设备维护与维修任务的执行效能。' : locale === 'en' ? 'Monitor daily maintenance and repair task performance.' : 'Theo dõi hiệu suất thực hiện các nhiệm vụ bảo trì và sửa chữa hàng ngày.'}
                                </Typography>
                            </Box>

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Paper sx={{ display: 'flex', alignItems: 'center', p: 0.5, px: 1, borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: 'none' }}>
                                    <IconButton size="small" onClick={() => setSelectedDate(prev => prev.subtract(1, 'week'))}>
                                        <ChevronLeft size={20} />
                                    </IconButton>

                                    <Button
                                        ref={dateButtonRef}
                                        color="inherit"
                                        onClick={() => setShowDatePicker(true)}
                                        startIcon={<CalendarIcon size={18} color="#666" />}
                                        endIcon={<ChevronDown size={16} />}
                                        sx={{
                                            mx: 1,
                                            textTransform: 'none',
                                            '& .MuiButton-startIcon': { mr: 1.5 }
                                        }}
                                    >
                                        <Box sx={{ textAlign: 'left' }}>
                                            <Typography variant="caption" display="block" color="text.secondary" sx={{ fontWeight: 700, lineHeight: 1 }}>
                                                DATE RANGE
                                            </Typography>
                                            <Typography variant="body2" fontWeight={600}>
                                                {weekDisplay.label}
                                            </Typography>
                                        </Box>
                                    </Button>

                                    <IconButton size="small" onClick={() => setSelectedDate(prev => prev.add(1, 'week'))}>
                                        <ChevronRight size={20} />
                                    </IconButton>
                                </Paper>

                                <DatePicker
                                    open={showDatePicker}
                                    onClose={() => setShowDatePicker(false)}
                                    value={selectedDate}
                                    onChange={(newValue) => {
                                        if (newValue) setSelectedDate(newValue);
                                        setShowDatePicker(false);
                                    }}
                                    slotProps={{
                                        textField: {
                                            sx: { display: 'none' }
                                        },
                                        popper: {
                                            anchorEl: dateButtonRef.current,
                                            placement: 'bottom-end',
                                            sx: { zIndex: 1300 }
                                        }
                                    }}
                                />
                            </Box>
                        </Box>

                        <Grid container spacing={3} sx={{ mb: 4 }}>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Card sx={{ borderRadius: 4, p: 3, display: 'flex', alignItems: 'center', gap: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                                    <Box sx={{ p: 2, borderRadius: 3, bgcolor: 'primary.50', color: 'primary.main' }}>
                                        <FileSignature size={32} />
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                                            {t('Avg Daily Maintenance')}
                                        </Typography>
                                        <Typography variant="h4" fontWeight={800}>
                                            {stats.mAvg}
                                        </Typography>
                                    </Box>
                                </Card>
                            </Grid>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Card sx={{ borderRadius: 4, p: 3, display: 'flex', alignItems: 'center', gap: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                                    <Box sx={{ p: 2, borderRadius: 3, bgcolor: 'error.50', color: 'error.main' }}>
                                        <Wrench size={32} />
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                                            {t('Avg Daily Repairs')}
                                        </Typography>
                                        <Typography variant="h4" fontWeight={800}>
                                            {stats.rAvg}
                                        </Typography>
                                    </Box>
                                </Card>
                            </Grid>
                        </Grid>

                        <Grid container spacing={4}>
                            <Grid size={{ xs: 12, lg: 6 }}>
                                <Card sx={{ borderRadius: 4, p: 3, boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
                                        <Box>
                                            <Typography variant="h6" fontWeight={700}>{t('Maintenance Tasks')}</Typography>

                                            <Typography variant="caption" color="text.secondary">{locale === 'cn' ? '每日例行保養與檢查筆數' : locale === 'en' ? 'Daily maintenance and inspection count' : 'Số lượng bảo trì và kiểm tra hàng ngày'}</Typography>
                                        </Box>
                                        <Box sx={{ textAlign: 'right' }}>
                                            <Typography variant="h5" fontWeight={800} color="primary.main">{stats.mTotal}</Typography>
                                            <Typography variant="caption" fontWeight={700} color="text.secondary">{t('Total Logs').toUpperCase()}</Typography>
                                        </Box>
                                    </Box>
                                    <Box sx={{ height: 300, width: '100%' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={maintenanceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                                <XAxis
                                                    dataKey="name"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#999', fontSize: 12 }}
                                                    dy={10}
                                                />
                                                <YAxis
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#999', fontSize: 12 }}
                                                />
                                                <RechartsTooltip
                                                    cursor={{ fill: 'transparent' }}
                                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
                                                />
                                                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={40}>
                                                    {maintenanceChartData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill="#2563eb" />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </Box>
                                </Card>
                            </Grid>

                            <Grid size={{ xs: 12, lg: 6 }}>
                                <Card sx={{ borderRadius: 4, p: 3, boxShadow: '0 10px 30px rgba(0,0,0,0.04)' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
                                        <Box>
                                            <Typography variant="h6" fontWeight={700}>{t('Repair Tasks')}</Typography>

                                            <Typography variant="caption" color="text.secondary">{locale === 'cn' ? '每日緊急報修與處理筆數' : locale === 'en' ? 'Daily emergency repair and handling count' : 'Số lượng bảo trì và kiểm tra hàng ngày'}</Typography>
                                        </Box>
                                        <Box sx={{ textAlign: 'right' }}>
                                            <Typography variant="h5" fontWeight={800} color="error.main">{stats.rTotal}</Typography>
                                            <Typography variant="caption" fontWeight={700} color="text.secondary">{t('Total Reports').toUpperCase()}</Typography>
                                        </Box>
                                    </Box>
                                    <Box sx={{ height: 300, width: '100%' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={repairChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                                <XAxis
                                                    dataKey="name"
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#999', fontSize: 12 }}
                                                    dy={10}
                                                />
                                                <YAxis
                                                    axisLine={false}
                                                    tickLine={false}
                                                    tick={{ fill: '#999', fontSize: 12 }}
                                                />
                                                <RechartsTooltip
                                                    cursor={{ fill: 'transparent' }}
                                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
                                                />
                                                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={40}>
                                                    {repairChartData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill="#dc2626" />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </Box>
                                </Card>
                            </Grid>
                        </Grid>
                    </Container>
                </Box>
            </PageLayout>
        </LocalizationProvider>
    );
}
