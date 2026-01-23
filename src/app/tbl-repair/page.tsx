'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
    Box, Card, Typography, TextField, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableSortLabel, Paper, IconButton, Chip, TablePagination, Divider, Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress, Tooltip, Popover,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import {
    RefreshCw, Search, Pencil, Trash2, Info, Eye, X, Calendar as CalendarIcon, ChevronDown,
} from 'lucide-react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { PickersDay, PickersDayProps } from '@mui/x-date-pickers/PickersDay';
import { styled } from '@mui/material/styles';
import dayjs, { Dayjs } from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

// Extend dayjs
dayjs.extend(isBetween);

interface RepairRow {
    asset_code: string;
    asset_name: any;
    storage_dept: string;
    storage_area: string;
    created_at: string | null;
    last_maintenance_date: string | null;
    submitter: string;
    cancel: any;
    accepted: string | null;
    [key: string]: any;
}

interface GroupedRepair {
    asset_code: string;
    asset_name: any;
    storage_dept: string;
    storage_area: string;
    date: string | null;
    submitter: string;
    tasksCount: number;
    cancel: boolean;
    accepted: string | null;
    _firstRow: RepairRow;
}

type Order = 'asc' | 'desc';

interface HeadCell {
    id: keyof GroupedRepair;
    label: string;
    numeric: boolean;
    sortable?: boolean;
    align?: 'left' | 'center' | 'right';
}

const headCells = (t: any): HeadCell[] => [
    { id: 'date', numeric: false, label: t('Date'), sortable: true, align: 'center' },
    { id: 'storage_dept', numeric: false, label: t('Storage Dept'), sortable: true, align: 'left' },
    { id: 'storage_area', numeric: false, label: t('Storage Area'), sortable: true, align: 'center' },
    { id: 'asset_name', numeric: false, label: t('Equipment Name'), sortable: true, align: 'left' },
    { id: 'tasksCount', numeric: true, label: t('Fixing tasks'), sortable: true, align: 'center' },
    { id: 'cancel', numeric: false, label: t('Status'), sortable: true, align: 'center' },
    { id: 'accepted', numeric: false, label: t('Accepted'), sortable: true, align: 'center' },
    { id: 'submitter', numeric: false, label: t('Submitter'), sortable: true, align: 'center' },
];

interface EnhancedTableProps {
    onRequestSort: (event: React.MouseEvent<unknown>, property: keyof GroupedRepair) => void;
    order: Order;
    orderBy: string;
    t: any;
}

function EnhancedTableHead(props: EnhancedTableProps) {
    const { order, orderBy, onRequestSort, t } = props;
    const createSortHandler = (property: keyof GroupedRepair) => (event: React.MouseEvent<unknown>) => {
        onRequestSort(event, property);
    };

    return (
        <TableHead>
            <TableRow>
                <TableCell align="center" width={60}>#</TableCell>
                <TableCell align="center" width={100}>{t('Actions')}</TableCell>
                {headCells(t).map((headCell) => (
                    <TableCell
                        key={headCell.id}
                        align={headCell.align || (headCell.numeric ? 'right' : 'left')}
                        sortDirection={orderBy === headCell.id ? order : false}

                    >
                        {headCell.sortable ? (
                            <TableSortLabel
                                active={orderBy === headCell.id}
                                direction={orderBy === headCell.id ? order : 'asc'}
                                onClick={createSortHandler(headCell.id)}
                            >
                                {headCell.label}
                                {orderBy === headCell.id ? (
                                    <Box component="span" sx={visuallyHidden}>
                                        {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                                    </Box>
                                ) : null}
                            </TableSortLabel>
                        ) : (
                            headCell.label
                        )}
                    </TableCell>
                ))}
            </TableRow>
        </TableHead>
    );
}

function descendingComparator<T>(a: T, b: T, orderBy: keyof T) {
    let valA = a[orderBy];
    let valB = b[orderBy];

    if (valB < valA) return -1;
    if (valB > valA) return 1;
    return 0;
}

function getComparator<Key extends keyof any>(
    order: Order,
    orderBy: Key,
): (
    a: { [key in Key]: any },
    b: { [key in Key]: any },
) => number {
    return order === 'desc'
        ? (a, b) => descendingComparator(a, b, orderBy)
        : (a, b) => -descendingComparator(a, b, orderBy);
}

// --- Custom Day Component for Range Highlighting ---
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

export default function TblRepairPage() {
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const { user: activeUser } = useAuth();

    const [search, setSearch] = useState('');
    const [isReloading, setIsReloading] = useState(false);
    const [raw, setRaw] = useState<RepairRow[]>([]);
    const [deleteReason, setDeleteReason] = useState('');
    const [selectItemDelete, setSelectItemDelete] = useState<GroupedRepair | null>(null);
    const [dialogCancelItem, setDialogCancelItem] = useState(false);
    const [infoCancelDialog, setInfoCancelDialog] = useState(false);
    const [cancelInfo, setCancelInfo] = useState<any>(null);

    // Date filter state
    const [startDate, setStartDate] = useState<Dayjs | null>(dayjs().subtract(10, 'day'));
    const [endDate, setEndDate] = useState<Dayjs | null>(dayjs());

    // Date picker popover state
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const openDatePicker = Boolean(anchorEl);

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<keyof GroupedRepair>('date');
    const [dense, setDense] = useState(true);
    const searchTimer = React.useRef<any>(null);

    const getRepairData = async (searchVal?: string) => {
        try {
            setIsReloading(true);
            const payload = {
                search: (searchVal !== undefined ? searchVal : search).trim(),
            };
            const res: any = await backend.post('/ems/getRepairData', payload);

            if (res?.success) {
                const processedRaw = (Array.isArray(res.data) ? res.data : []).map((row: any) => {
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
                setRaw(processedRaw);
                setPage(0);
            } else {
                setRaw([]);
            }
        } catch (e) {
            console.error('getRepairData error:', e);
            setRaw([]);
        } finally {
            setIsReloading(false);
        }
    };

    useEffect(() => {
        getRepairData();
    }, []);

    const newer = (a: string | null, b: string | null) => {
        if (!a) return false;
        if (!b) return true;
        const ta = new Date(a).getTime();
        const tb = new Date(b).getTime();
        return isFinite(ta) && isFinite(tb) ? ta > tb : String(a) > String(b);
    };

    const grouped = useMemo(() => {
        const map = new Map<string, GroupedRepair>();

        for (const r of raw) {
            const isCancelled = !!r.cancel;
            const createdDate = r.created_at ? dayjs(r.created_at).format('YYYY-MM-DD') : null;
            const key = `${r.asset_code || '(unknown)'}|${createdDate}`;

            if (!map.has(key)) {
                map.set(key, {
                    asset_code: r.asset_code,
                    asset_name: r.asset_name,
                    storage_dept: r.storage_dept,
                    storage_area: r.storage_area,
                    date: createdDate || r.last_maintenance_date || null,
                    submitter: r.submitter || '-',
                    tasksCount: 0,
                    cancel: isCancelled,
                    accepted: r.accepted || null,
                    _firstRow: r,
                });
            }

            const g = map.get(key)!;
            g.tasksCount += 1;

            const dNew = r.created_at || r.last_maintenance_date || null;
            if (newer(dNew, g.date)) g.date = dNew;

            if (r.asset_name) g.asset_name = r.asset_name;
            if (r.submitter) g.submitter = r.submitter;
        }

        const allData = Array.from(map.values());

        // Filter by date range purely on client side
        return allData.filter(item => {
            if (!startDate && !endDate) return true;
            if (!item.date) return false;

            const itemDate = dayjs(item.date);
            // If only startDate is selected
            if (startDate && !endDate) {
                return itemDate.isSame(startDate, 'day') || itemDate.isAfter(startDate, 'day');
            }
            // If both start and end dates are selected
            if (startDate && endDate) {
                return itemDate.isBetween(startDate, endDate, 'day', '[]');
            }
            return true;
        });
    }, [raw, startDate, endDate]);

    const formatDate = (v: string | null) => {
        if (!v) return '-';
        const d = new Date(v);
        if (!isFinite(d.getTime())) return v;
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}/${mm}/${dd}`;
    };

    const getAssetNameByLanguage = (assetName: any) => {
        if (!assetName) return '';
        if (typeof assetName === 'string') return assetName;
        if (typeof assetName === 'object') {
            return assetName[locale] || assetName.en || '';
        }
        return '';
    };

    const goToRepair = (groupRow: GroupedRepair) => {
        try {
            const payload = { ...groupRow._firstRow, tasksCount: groupRow.tasksCount };
            localStorage.setItem('ems:selectedAsset', JSON.stringify(payload));
            router.push('/repair');
        } catch (e) {
            console.error('goToRepair error:', e);
        }
    };

    const openDialogCancel = (item: GroupedRepair) => {
        setSelectItemDelete(item);
        setDialogCancelItem(true);
    };

    const showInfoCancel = (cancelRaw: any) => {
        try {
            setCancelInfo(typeof cancelRaw === 'string' ? JSON.parse(cancelRaw) : cancelRaw);
            setInfoCancelDialog(true);
        } catch (e) {
            console.error('Invalid cancel JSON:', cancelRaw);
        }
    };

    const handleDeleteItem = async () => {
        if (!selectItemDelete) return;

        const params = {
            asset_code: selectItemDelete.asset_code,
            submitter: activeUser
                ? `${activeUser.username} - ${activeUser.name}`
                : '',
            deleteReason: deleteReason
        };

        try {
            const res: any = await backend.post('/ems/deleteItemRepair', params);
            if (res?.success) {
                getRepairData();
            }
        } catch (e) {
            console.error('deleteItemRepair error:', e);
        } finally {
            setDialogCancelItem(false);
            setDeleteReason('');
        }
    };

    const handleRequestSort = (
        event: React.MouseEvent<unknown>,
        property: keyof GroupedRepair,
    ) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const handleOpenDatePicker = (event: React.MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    };

    const handleCloseDatePicker = () => {
        setAnchorEl(null);
    };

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

    const handleClearDateFilter = () => {
        setStartDate(null);
        setEndDate(null);
        setPage(0);
        handleCloseDatePicker();
    };

    const rangeLabel = startDate && endDate
        ? `${startDate.format('YYYY/MM/DD')} — ${endDate.format('YYYY/MM/DD')}`
        : (startDate ? `${startDate.format('YYYY/MM/DD')} — ...` : 'Select Range');

    const visibleRows = useMemo(
        () =>
            [...grouped]
                .sort(getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
        [grouped, order, orderBy, page, rowsPerPage],
    );

    return (
        <PageLayout>
            <Box sx={{ p: 1 }}>
                <Card sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <Box sx={{
                        p: 0.5,
                        bgcolor: 'primary.main',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2,
                        px: 2
                    }}>
                        <Typography variant="h6" sx={{ flexGrow: 1 }}>
                            {t('Pending Repair Items')}
                        </Typography>

                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                            <Paper sx={{ display: 'flex', alignItems: 'center', p: 0.5, px: 1, borderRadius: 3, border: '1px solid', borderColor: 'grey.200', boxShadow: 'none', bgcolor: 'white' }}>
                                <Button
                                    color="inherit"
                                    onClick={handleOpenDatePicker}
                                    startIcon={<CalendarIcon size={18} color="#666" />}
                                    endIcon={<ChevronDown size={16} />}
                                    sx={{
                                        mx: 1,
                                        textTransform: 'none',
                                        color: 'text.primary',
                                        '& .MuiButton-startIcon': { mr: 1.5 }
                                    }}
                                >
                                    <Box sx={{ textAlign: 'left' }}>
                                        {/* <Typography variant="caption" display="block" color="text.secondary" sx={{ fontWeight: 700, lineHeight: 1 }}>
                                            DATE RANGE
                                        </Typography> */}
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
                                            onClick={handleClearDateFilter}
                                            variant="text"
                                            size="small"
                                            color="error"
                                        >
                                            {t('Clear') || 'Clear'}
                                        </Button>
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
                        </LocalizationProvider>

                        <TextField
                            size="small"
                            placeholder={t('Search')}
                            value={search}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSearch(val);
                                clearTimeout(searchTimer.current);
                                searchTimer.current = setTimeout(() => {
                                    getRepairData(val);
                                }, 300);
                            }}
                            sx={{
                                bgcolor: 'white',
                                borderRadius: 1,
                                width: { xs: '100%', sm: 280 }
                            }}
                            InputProps={{
                                startAdornment: (
                                    <Search size={18} style={{ marginRight: 8, color: '#666' }} />
                                ),
                                endAdornment: search && (
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setSearch('');
                                            // Trigger reload with empty search
                                            const payload = {
                                                search: '',
                                            };
                                            backend.post('/ems/getRepairData', payload).then((res: any) => {
                                                if (res?.success) {
                                                    getRepairData();
                                                }
                                            });
                                        }}
                                        sx={{ color: '#999' }}
                                    >
                                        <X size={16} />
                                    </IconButton>
                                )
                            }}
                        />

                        <Button
                            variant="contained"
                            color="inherit"
                            size="small"
                            onClick={() => getRepairData()}
                            startIcon={isReloading ? <CircularProgress size={16} color="inherit" /> : <RefreshCw size={16} />}
                            sx={{ color: 'primary.main' }}
                        >
                            {t('Reload')}
                        </Button>
                    </Box>

                    <TableContainer component={Paper} sx={{ maxHeight: '75vh', maxWidth: '100%', overflowX: 'auto' }}>
                        <Table stickyHeader size={dense ? 'small' : 'medium'}>
                            <EnhancedTableHead
                                order={order}
                                orderBy={orderBy as string}
                                onRequestSort={handleRequestSort}
                                t={t}
                            />
                            <TableBody>
                                {visibleRows.map((item, index) => (
                                    <TableRow
                                        key={`${item.asset_code}-${item.cancel}`}
                                        hover
                                        sx={{
                                            bgcolor: item.cancel ? '#bebebe' : 'inherit',
                                            fontStyle: item.cancel ? 'italic' : 'normal'
                                        }}
                                    >
                                        <TableCell align="center">{page * rowsPerPage + index + 1}</TableCell>
                                        <TableCell align="center">
                                            <Tooltip title={item.cancel ? t('View') : t('Edit / Fill')}>
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => goToRepair(item)}
                                                >
                                                    {item.cancel ? <Eye size={18} /> : <Pencil size={18} />}
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title={t('Cancel')}>
                                                <IconButton
                                                    size="small"
                                                    color="error"
                                                    disabled={item.cancel}
                                                    onClick={() => openDialogCancel(item)}
                                                    sx={{ ml: 1 }}
                                                >
                                                    <Trash2 size={18} />
                                                </IconButton>
                                            </Tooltip>
                                        </TableCell>
                                        <TableCell align="center">{formatDate(item.date)}</TableCell>
                                        <TableCell>{item.storage_dept}</TableCell>
                                        <TableCell align="center">{item.storage_area}</TableCell>
                                        <TableCell>{getAssetNameByLanguage(item.asset_name)}</TableCell>
                                        <TableCell align="center">
                                            <Chip
                                                label={item.tasksCount}
                                                size="small"
                                                color="primary"
                                                onClick={() => goToRepair(item)}
                                                sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                                            />
                                        </TableCell>
                                        <TableCell align="center">
                                            {item.cancel ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'error.main' }}>
                                                    {t('Canceled')}
                                                    <IconButton size="small" onClick={() => showInfoCancel(item._firstRow.cancel)}>
                                                        <Info size={16} />
                                                    </IconButton>
                                                </Box>
                                            ) : '-'}
                                        </TableCell>
                                        <TableCell align="center">{item.accepted || '-'}</TableCell>
                                        <TableCell align="center">{item.submitter}</TableCell>
                                    </TableRow>
                                ))}
                                {visibleRows.length === 0 && !isReloading && (
                                    <TableRow>
                                        <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                                            {t('No data found')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <Divider />
                    <TablePagination
                        rowsPerPageOptions={[5, 10, 25, 50, 100]}
                        component="div"
                        count={grouped.length}
                        rowsPerPage={rowsPerPage}
                        page={page}
                        onPageChange={(_, newPage) => setPage(newPage)}
                        onRowsPerPageChange={(e) => {
                            setRowsPerPage(parseInt(e.target.value, 10));
                            setPage(0);
                        }}
                    />
                </Card>
            </Box>

            {/* Cancel Item Dialog */}
            <Dialog open={dialogCancelItem} onClose={() => setDialogCancelItem(false)}>
                <DialogTitle>{t('Confirm Delete')}</DialogTitle>
                <DialogContent>
                    <Typography sx={{ mb: 2 }}>{t('Please provide a reason for cancellation:')}</Typography>
                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        variant="outlined"
                        label={t('Cancellation Reason')}
                        value={deleteReason}
                        onChange={(e) => setDeleteReason(e.target.value)}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialogCancelItem(false)}>{t('Cancel')}</Button>
                    <Button onClick={handleDeleteItem} color="error" variant="contained">
                        {t('Delete')}
                    </Button>
                </DialogActions>
            </Dialog >

            {/* Cancel Info Dialog */}
            <Dialog open={infoCancelDialog} onClose={() => setInfoCancelDialog(false)} maxWidth="xs">
                <DialogTitle>{t('Cancel Information')}</DialogTitle>
                <DialogContent>
                    {cancelInfo && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 1 }}>
                            <Typography variant="body2"><strong>{t('Who:')}</strong> {cancelInfo.who}</Typography>
                            <Typography variant="body2"><strong>{t('When:')}</strong> {cancelInfo.when}</Typography>
                            <Typography variant="body2"><strong>{t('Reason:')}</strong> {cancelInfo.reason}</Typography>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setInfoCancelDialog(false)}>{t('Close')}</Button>
                </DialogActions>
            </Dialog>
        </PageLayout>
    );
}
