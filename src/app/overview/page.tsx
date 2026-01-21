'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Box,
    Card,
    Typography,
    Grid,
    Paper,
    CircularProgress,
    Button,
    Container,
    Popover,
    Switch,
} from '@mui/material';
import {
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

// Date picker imports (Community Version)
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { PickersDay, PickersDayProps } from '@mui/x-date-pickers/PickersDay';
import { styled } from '@mui/material/styles';
import dayjs, { Dayjs } from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import 'dayjs/locale/vi';
import 'dayjs/locale/zh-cn';

// Extend dayjs
dayjs.extend(isBetween);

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
    last_maintenance_date: string | null;
    cancel: any;
    submitter: string;
    accepted: string | null;
}

interface GroupedRepair {
    asset_code: string;
    asset_name: any;
    created_at: string | null; // Use created_at to map to 'date' for consistency with chart logic
    submitter: string;
    tasksCount: number;
    cancel: boolean;
    accepted: string | null;
}

// --- Custom Day Component for Range Highlighting ---
// Fix: PickersDayProps is not generic in some versions, removing <Dayjs>
interface CustomPickerDayProps extends PickersDayProps {
    dayIsBetween: boolean;
    isFirstDay: boolean;
    isLastDay: boolean;
}

const CustomPickersDay = styled(PickersDay, {
    shouldForwardProp: (prop) => prop !== 'dayIsBetween' && prop !== 'isFirstDay' && prop !== 'isLastDay',
})<CustomPickerDayProps>(({ theme, dayIsBetween, isFirstDay, isLastDay }) => ({
    ...(dayIsBetween && {
        borderRadius: 0,
        backgroundColor: theme.palette.primary.light,
        color: theme.palette.common.white,
        '&:hover': {
            backgroundColor: theme.palette.primary.light,
        },
    }),
    ...(isFirstDay && {
        borderTopLeftRadius: '50%',
        borderBottomLeftRadius: '50%',
        backgroundColor: theme.palette.primary.main,
        color: theme.palette.common.white,
        '&:hover': {
            backgroundColor: theme.palette.primary.dark,
        }
    }),
    ...(isLastDay && {
        borderTopRightRadius: '50%',
        borderBottomRightRadius: '50%',
        backgroundColor: theme.palette.primary.main,
        color: theme.palette.common.white,
        '&:hover': {
            backgroundColor: theme.palette.primary.dark,
        }
    }),
}));

function DaySlot(props: PickersDayProps & { startDate?: Dayjs | null; endDate?: Dayjs | null }) {
    const { day, startDate, endDate, ...other } = props;

    if (!day) return <PickersDay day={day} {...other} />;

    const start = startDate ? (startDate as Dayjs).startOf('day') : null;
    const end = endDate ? (endDate as Dayjs).startOf('day') : null;
    const current = (day as Dayjs).startOf('day');

    const isFirstDay = start ? current.isSame(start, 'day') : false;
    const isLastDay = end ? current.isSame(end, 'day') : false;

    const dayIsBetween = start && end
        ? current.isAfter(start) && current.isBefore(end)
        : false;

    return (
        <CustomPickersDay
            {...other}
            day={day}
            dayIsBetween={dayIsBetween}
            isFirstDay={isFirstDay}
            isLastDay={isLastDay}
        />
    );
}
// ---------------------------------------------------

export default function OverviewPage() {
    const t = useTranslations();
    const locale = useLocale();

    const [isLoading, setIsLoading] = useState(true);
    const [maintenanceData, setMaintenanceData] = useState<MaintenanceRow[]>([]);
    const [repairData, setRepairData] = useState<RepairRow[]>([]);

    // Date range state
    const [startDate, setStartDate] = useState<Dayjs | null>(dayjs().subtract(6, 'day'));
    const [endDate, setEndDate] = useState<Dayjs | null>(dayjs());

    // Chart orientation state
    const [chartOrientation, setChartOrientation] = useState<'horizontal' | 'vertical'>('horizontal');

    // Date picker popover state
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const openDatePicker = Boolean(anchorEl);

    const handleOpenDatePicker = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleCloseDatePicker = () => {
        setAnchorEl(null);
    };

    const fetchData = async () => {
        try {
            setIsLoading(true);
            const [mRes, rRes] = await Promise.all([
                backend.post<{ success: boolean; data: MaintenanceRow[] }>('/ems/getDataMaintenance', { search: '' }),
                backend.post<{ success: boolean; data: RepairRow[] }>('/ems/getRepairData', { search: '' })
            ]);

            const mData = mRes as unknown as { success: boolean; data: MaintenanceRow[] };
            const rData = rRes as unknown as { success: boolean; data: RepairRow[] };

            if (mData?.success) setMaintenanceData(mData.data || []);
            if (rData?.success) {
                // Ensure helper fields are populated or parsed if necessary (similar to tbl-repair logic)
                const processedRaw = (Array.isArray(rData.data) ? rData.data : []).map((row: any) => {
                    if (typeof row.cancel === 'string' && row.cancel.trim() !== '') {
                        try {
                            row.cancel = JSON.parse(row.cancel);
                        } catch (e) {
                            console.warn('Invalid cancel JSON:', row.cancel);
                            row.cancel = null;
                        }
                    }
                    return row;
                });
                setRepairData(processedRaw);
            }
        } catch (e) {
            console.error('Fetch overview data error:', e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const newer = (a: string | null, b: string | null) => {
        if (!a) return false;
        if (!b) return true;
        const ta = new Date(a).getTime();
        const tb = new Date(b).getTime();
        return isFinite(ta) && isFinite(tb) ? ta > tb : String(a) > String(b);
    };

    const aggregatedRepairData = useMemo(() => {
        const map = new Map<string, GroupedRepair>();

        for (const r of repairData) {
            const isCancelled = !!r.cancel;
            const key = `${r.asset_code || '(unknown)'}|${isCancelled ? 'cancelled' : 'active'}`;

            if (!map.has(key)) {
                map.set(key, {
                    asset_code: r.asset_code,
                    asset_name: r.asset_name,
                    created_at: r.created_at || r.last_maintenance_date || null,
                    submitter: r.submitter || '-',
                    tasksCount: 0,
                    cancel: isCancelled,
                    accepted: r.accepted || null,
                });
            }

            const g = map.get(key)!;
            g.tasksCount += 1;

            const dNew = r.created_at || r.last_maintenance_date || null;
            if (newer(dNew, g.created_at)) g.created_at = dNew;

            if (r.asset_name) g.asset_name = r.asset_name;
            if (r.submitter) g.submitter = r.submitter;
        }

        return Array.from(map.values());
    }, [repairData]);

    const handleDateChange = (newDate: Dayjs | null) => {
        if (!newDate) return;

        if (!startDate || (startDate && endDate)) {
            setStartDate(newDate);
            setEndDate(null);
        } else if (startDate && !endDate) {
            if (newDate.isAfter(startDate) || newDate.isSame(startDate, 'day')) {
                setEndDate(newDate);
            } else {
                setStartDate(newDate);
            }
        }
    };

    const processChartData = React.useCallback((rawData: (MaintenanceRow | GroupedRepair)[], dateField: string) => {
        if (!startDate || !endDate) return [];

        const result: DailyData[] = [];
        const daysDiff = endDate.diff(startDate, 'day');
        const loopDays = Math.max(0, daysDiff);

        for (let i = 0; i <= loopDays; i++) {
            const date = startDate.add(i, 'day');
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
    }, [startDate, endDate]);

    const maintenanceChartData = useMemo(() => processChartData(maintenanceData, 'last_maintenance_date'), [maintenanceData, processChartData]);
    const repairChartData = useMemo(() => processChartData(aggregatedRepairData, 'created_at'), [aggregatedRepairData, processChartData]);

    const stats = useMemo(() => {
        const mTotal = maintenanceChartData.reduce((acc, curr) => acc + curr.count, 0);
        const rTotal = repairChartData.reduce((acc, curr) => acc + curr.count, 0);
        const daysCount = maintenanceChartData.length || 1;

        return {
            mTotal,
            rTotal,
            mAvg: (mTotal / daysCount).toFixed(1),
            rAvg: (rTotal / daysCount).toFixed(1)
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

    const dayjsLocale = locale === 'vi' ? 'vi' : (locale === 'cn' ? 'zh-cn' : 'en');

    const rangeLabel = startDate && endDate
        ? `${startDate.format('YYYY/MM/DD')} — ${endDate.format('YYYY/MM/DD')}`
        : (startDate ? `${startDate.format('YYYY/MM/DD')} — ...` : 'Select Range');

    // Reusable Chart Component
    const ChartDisplay = ({ data, color }: { data: DailyData[], color: string }) => {
        const isVertical = chartOrientation === 'vertical';

        // Customization: Adjust 'itemSize' to control the spacing between bars/days.
        // Smaller value = bars closer together. Larger value = bars further apart.
        const itemSize = 40;
        const minChartSize = 300;
        const dynamicWidth = isVertical ? '100%' : Math.max(data.length * itemSize, 100);
        const dynamicHeight = isVertical ? Math.max(data.length * itemSize, minChartSize) : '100%';

        return (
            <Box sx={{ width: '100%', height: '100%', overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ flex: 1, minWidth: isVertical ? '100%' : dynamicWidth, minHeight: isVertical ? dynamicHeight : '100%', position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={data}
                            layout={isVertical ? 'vertical' : 'horizontal'}
                            margin={{ top: 10, right: 30, left: isVertical ? 0 : -20, bottom: 0 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" horizontal={!isVertical} vertical={!isVertical} stroke="#f0f0f0" />

                            {isVertical ? (
                                <>
                                    <XAxis type="number" hide />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        width={50}
                                        axisLine={false}
                                        tickLine={false}
                                        interval={0}
                                        tick={{ fill: '#999', fontSize: 12 }}
                                    />
                                </>
                            ) : (
                                <>
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        interval={0}
                                        tick={{ fill: '#999', fontSize: 12 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#999', fontSize: 12 }}
                                    />
                                </>
                            )}

                            <RechartsTooltip
                                cursor={{ fill: 'transparent' }}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)' }}
                            />
                            <Bar
                                dataKey="count"
                                radius={isVertical ? [0, 6, 6, 0] : [6, 6, 0, 0]}
                                barSize={40}
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={color} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </Box>
            </Box>
        );
    };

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

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'white', px: 2, py: 0.5, borderRadius: 3, border: '1px solid', borderColor: 'grey.200' }}>
                                    <Switch
                                        size="small"
                                        checked={chartOrientation === 'vertical'}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setChartOrientation(e.target.checked ? 'vertical' : 'horizontal')}
                                        inputProps={{ 'aria-label': 'chart orientation' }}
                                    />
                                    <Typography variant="caption" sx={{ ml: 1, fontWeight: 600, color: 'text.secondary' }}>
                                        {chartOrientation === 'vertical' ? 'Vertical Mode' : 'Horizontal Mode'}
                                    </Typography>
                                </Box>

                                <Paper sx={{ display: 'flex', alignItems: 'center', p: 0.5, px: 1, borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: 'none' }}>
                                    <Button
                                        color="inherit"
                                        onClick={handleOpenDatePicker}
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
                                                {rangeLabel}
                                            </Typography>
                                        </Box>
                                    </Button>
                                </Paper>

                                <Popover
                                    open={openDatePicker}
                                    anchorEl={anchorEl}
                                    onClose={handleCloseDatePicker}
                                    anchorOrigin={{
                                        vertical: 'bottom',
                                        horizontal: 'right',
                                    }}
                                    transformOrigin={{
                                        vertical: 'top',
                                        horizontal: 'right',
                                    }}
                                    slotProps={{
                                        paper: {
                                            sx: { mt: 1, borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }
                                        }
                                    }}
                                >
                                    <Box sx={{ p: 1 }}>
                                        <DateCalendar
                                            value={startDate}
                                            onChange={handleDateChange}
                                            slots={{ day: DaySlot }}
                                            slotProps={{
                                                day: {
                                                    startDate,
                                                    endDate,
                                                } as any,
                                            }}
                                        />
                                        <Box sx={{ px: 2, pb: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                                            <Button
                                                onClick={handleCloseDatePicker}
                                                variant="outlined"
                                                size="small"
                                            >
                                                {t('Close') || "Cancel"}
                                            </Button>
                                            <Button
                                                onClick={handleCloseDatePicker}
                                                variant="contained"
                                                size="small"
                                                disabled={!startDate || !endDate}
                                            >
                                                {t('Apply') || "Apply"}
                                            </Button>
                                        </Box>
                                    </Box>
                                </Popover>
                            </Box>
                        </Box>

                        <Grid container spacing={3} sx={{ mb: 4 }}>
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Card sx={{ borderRadius: 4, p: 1, display: 'flex', alignItems: 'center', gap: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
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
                                <Card sx={{ borderRadius: 4, p: 1, display: 'flex', alignItems: 'center', gap: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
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
                            <Grid size={{ xs: 12, lg: 12 }}>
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
                                    <Box sx={{ height: 350, width: '100%', resize: 'vertical', overflow: 'hidden', minHeight: 100 }}>
                                        <ChartDisplay data={maintenanceChartData} color="#2563eb" />
                                    </Box>
                                </Card>
                            </Grid>

                            <Grid size={{ xs: 12, lg: 12 }}>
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
                                    <Box sx={{ height: 350, width: '100%', resize: 'vertical', overflow: 'hidden', minHeight: 100 }}>
                                        <ChartDisplay data={repairChartData} color="#dc2626" />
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
