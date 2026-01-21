'use client';

import React, { useState, useEffect } from 'react';
import {
    Box,
    Card,
    Typography,
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    TablePagination,
    Paper,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Tooltip,
    Popover,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import {
    RefreshCw,
    Search,
    Pencil,
    Eye,
    Trash2,
    Info,
    Check,
    X,
    Calendar as CalendarIcon,
    ChevronDown,
} from 'lucide-react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateCalendar } from '@mui/x-date-pickers/DateCalendar';
import { PickersDay, PickersDayProps } from '@mui/x-date-pickers/PickersDay';
import { styled } from '@mui/material/styles';
import dayjs, { Dayjs } from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

// Extend dayjs
// Extend dayjs
dayjs.extend(isBetween);
dayjs.extend(customParseFormat);

interface MaintenanceRow {
    id: number;
    asset_code: string;
    asset_name: any;
    last_maintenance_date: string | null;
    '2nd_maintenance': any[];
    '3rd_maintenance': any[];
    status: string;
    cancel: any;
    submitter: string;
    [key: string]: any;
}

type Order = 'asc' | 'desc';

interface HeadCell {
    disablePadding: boolean;
    id: keyof MaintenanceRow;
    label: string;
    numeric: boolean;
    sortable?: boolean;
}

const headCells = (t: any): HeadCell[] => [
    { id: 'last_maintenance_date', numeric: false, disablePadding: false, label: t('Previous repair date'), sortable: true },
    { id: 'asset_code', numeric: false, disablePadding: false, label: t('Asset Number'), sortable: true },
    { id: 'asset_name', numeric: false, disablePadding: false, label: t('Asset Name'), sortable: true },
    { id: '2nd_maintenance', numeric: false, disablePadding: false, label: ('2nd'), sortable: false },
    { id: '3rd_maintenance', numeric: false, disablePadding: false, label: ('3rd'), sortable: false },
    { id: 'status', numeric: false, disablePadding: false, label: t('Status'), sortable: true },
    { id: 'cancel', numeric: false, disablePadding: false, label: t('Status Maintenance'), sortable: true },
    { id: 'submitter', numeric: false, disablePadding: false, label: t('Submitter'), sortable: true },
];

interface EnhancedTableProps {
    onRequestSort: (event: React.MouseEvent<unknown>, property: keyof MaintenanceRow) => void;
    order: Order;
    orderBy: string;
    t: any;
}

function EnhancedTableHead(props: EnhancedTableProps) {
    const { order, orderBy, onRequestSort, t } = props;
    const createSortHandler = (property: keyof MaintenanceRow) => (event: React.MouseEvent<unknown>) => {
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
                        align={headCell.numeric ? 'right' : (headCell.id === 'asset_name' ? 'left' : 'center')}
                        padding={headCell.disablePadding ? 'none' : 'normal'}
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

    // Handle special cases like asset_name (object) or cancel (object/string)
    if (orderBy === 'asset_name') {
        // This is a bit tricky, might need locale awareness inside comparator if we wanted perfect sorting
        // But for now let's just use string representation
    }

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

export default function TblMaintenancePage() {
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const { user: activeUser } = useAuth();

    const [search, setSearch] = useState('');
    const [isReloading, setIsReloading] = useState(false);
    const [maintenanceData, setMaintenanceData] = useState<MaintenanceRow[]>([]);
    const [deleteReason, setDeleteReason] = useState('');
    const [selectItemDelete, setSelectItemDelete] = useState<MaintenanceRow | null>(null);
    const [dialogCancelItem, setDialogCancelItem] = useState(false);
    const [infoCancelDialog, setInfoCancelDialog] = useState(false);
    const [cancelInfo, setCancelInfo] = useState<any>(null);

    // Date filter state
    const [startDate, setStartDate] = useState<Dayjs | null>(dayjs().subtract(30, 'day'));
    const [endDate, setEndDate] = useState<Dayjs | null>(dayjs());

    // Date picker popover state
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const openDatePicker = Boolean(anchorEl);

    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<keyof MaintenanceRow>('id');
    const [page, setPage] = useState(0);
    const [dense, setDense] = useState(true);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const searchTimer = React.useRef<any>(null);

    const getDataMaintenance = async (searchVal?: string) => {
        try {
            setIsReloading(true);
            const payload = { search: (searchVal !== undefined ? searchVal : search).trim() };
            const res: any = await backend.post('/ems/getDataMaintenance', payload);

            if (res?.success) {
                const processed = (Array.isArray(res.data) ? res.data : []).map((item: any) => {
                    let cancel = item.cancel;
                    if (typeof cancel === 'string' && cancel.trim() !== '') {
                        try {
                            cancel = JSON.parse(cancel);
                        } catch (e) {
                            console.warn('Invalid cancel JSON:', cancel);
                            cancel = null;
                        }
                    }
                    return { ...item, cancel };
                });
                setMaintenanceData(processed);
            } else {
                setMaintenanceData([]);
            }
        } catch (e) {
            console.error('getDataMaintenance error:', e);
            setMaintenanceData([]);
        } finally {
            setIsReloading(false);
        }
    };

    useEffect(() => {
        getDataMaintenance();
    }, []);

    const hasRepair = (list: any[]) => {
        if (!Array.isArray(list) || list.length === 0) return false;
        return list.some((t) => t.type === 'repair' || t.type === null);
    };

    const getAssetNameByLanguage = (assetName: any) => {
        if (!assetName) return '';
        if (typeof assetName === 'string') return assetName;
        if (typeof assetName === 'object') {
            return assetName[locale] || assetName.en || '';
        }
        return '';
    };

    const goToMaintenance = (item: MaintenanceRow) => {
        try {
            localStorage.setItem('ems:selectedAsset', JSON.stringify(item));
            router.push('/maintenance');
        } catch (e) {
            console.error('goToMaintenance error:', e);
        }
    };

    const openDialogCancel = (item: MaintenanceRow) => {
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
            id: selectItemDelete.id,
            asset_code: selectItemDelete.asset_code,
            submitter: activeUser
                ? `${activeUser.username} - ${activeUser.name}`
                : '',
            deleteReason: deleteReason
        };

        try {
            const res: any = await backend.post('/ems/deleteItemMaintenance', params);
            if (res?.success) {
                getDataMaintenance();
            }
        } catch (e) {
            console.error('deleteItemMaintenance error:', e);
        } finally {
            setDialogCancelItem(false);
            setDeleteReason('');
        }
    };

    const handleRequestSort = (
        event: React.MouseEvent<unknown>,
        property: keyof MaintenanceRow,
    ) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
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
        setPage(0); // Reset page on filter change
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


    const filteredMaintenanceData = React.useMemo(() => {
        return maintenanceData.filter((item) => {
            if (!startDate && !endDate) return true;
            if (!item.last_maintenance_date) return false;

            const itemDate = dayjs(item.last_maintenance_date, ['YYYY-MM-DD', 'YYYY/MM/DD', 'DD/MM/YYYY', 'ISO 8601'], true);

            // If only startDate is selected
            if (startDate && !endDate) {
                return itemDate.isValid() && (itemDate.isSame(startDate, 'day') || itemDate.isAfter(startDate, 'day'));
            }
            // If both start and end dates are selected
            if (startDate && endDate) {
                return itemDate.isValid() && itemDate.isBetween(startDate, endDate, 'day', '[]');
            }
            return true;
        });
    }, [maintenanceData, startDate, endDate]);

    const visibleRows = React.useMemo(
        () =>
            [...filteredMaintenanceData]
                .sort(getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
        [filteredMaintenanceData, order, orderBy, page, rowsPerPage],
    );

    return (
        <PageLayout>
            <Box sx={{ p: 1 }}>
                <Card>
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
                            {t('Maintenance Data')}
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
                                    getDataMaintenance(val);
                                }, 300);
                            }}
                            onKeyPress={(e) => e.key === 'Enter' && getDataMaintenance()}
                            sx={{
                                bgcolor: 'white',
                                borderRadius: 1,
                                width: { xs: '100%', sm: 280 }
                            }}
                            InputProps={{
                                startAdornment: <Search size={18} style={{ marginRight: 8, color: '#666' }} />,
                                endAdornment: search && (
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setSearch('');
                                            // Trigger reload with empty search
                                            const payload = { search: '' };
                                            backend.post('/ems/getDataMaintenance', payload).then((res: any) => {
                                                if (res?.success) {
                                                    getDataMaintenance();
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
                            onClick={() => getDataMaintenance()}
                            startIcon={isReloading ? <CircularProgress size={16} color="inherit" /> : <RefreshCw size={16} />}
                            sx={{ color: 'primary.main' }}
                        >
                            {t('Reload')}
                        </Button>
                    </Box>

                    <TableContainer component={Paper} sx={{ maxHeight: '75vh' }}>
                        <Table stickyHeader size={dense ? 'small' : 'medium'}>
                            <EnhancedTableHead
                                order={order}
                                orderBy={orderBy as string}
                                onRequestSort={handleRequestSort}
                                t={t}
                            />
                            <TableBody>
                                {visibleRows.map((item, index) => (
                                    <TableRow key={item.id} hover sx={{
                                        bgcolor: item.cancel ? '#bebebe' : 'inherit',
                                        fontStyle: item.cancel ? 'italic' : 'normal'
                                    }}>
                                        <TableCell align="center">{page * rowsPerPage + index + 1}</TableCell>
                                        <TableCell align="center">
                                            <Tooltip title={t('Edit / Fill')}>
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => goToMaintenance(item)}
                                                >
                                                    {item.cancel !== null ? (
                                                        <Eye size={18} />
                                                    ) : (
                                                        <Pencil size={18} />
                                                    )}
                                                </IconButton>
                                            </Tooltip>
                                            <Tooltip title={t('Delete')}>
                                                <span>
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        disabled={item.cancel !== null}
                                                        onClick={() => openDialogCancel(item)}
                                                        sx={{ ml: 1 }}
                                                    >
                                                        <Trash2 size={18} />
                                                    </IconButton>
                                                </span>
                                            </Tooltip>
                                        </TableCell>
                                        <TableCell align="center">{item.last_maintenance_date || '-'}</TableCell>
                                        <TableCell align="center">{item.asset_code || '-'}</TableCell>
                                        <TableCell>{getAssetNameByLanguage(item.asset_name)}</TableCell>
                                        <TableCell align="center">
                                            {!hasRepair(item['2nd_maintenance']) ? (
                                                <Check size={20} color="#1976d2" />
                                            ) : '/'}
                                        </TableCell>
                                        <TableCell align="center">
                                            {!hasRepair(item['3rd_maintenance']) ? (
                                                <Check size={20} color="#1976d2" />
                                            ) : '/'}
                                        </TableCell>
                                        <TableCell align="center">{item.status || '-'}</TableCell>
                                        <TableCell align="center">
                                            {item.cancel ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'error.main' }}>
                                                    {t('Canceled')}
                                                    <IconButton size="small" onClick={() => showInfoCancel(item.cancel)}>
                                                        <Info size={16} />
                                                    </IconButton>
                                                </Box>
                                            ) : '-'}
                                        </TableCell>
                                        <TableCell align="center">{item.submitter || '-'}</TableCell>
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
                    <TablePagination
                        rowsPerPageOptions={[5, 10, 25, 50, 100]}
                        component="div"
                        count={filteredMaintenanceData.length}
                        rowsPerPage={rowsPerPage}
                        page={page}
                        onPageChange={handleChangePage}
                        onRowsPerPageChange={handleChangeRowsPerPage}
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
            </Dialog>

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