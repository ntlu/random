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
    Paper,
    IconButton,
    Chip,
    TablePagination,
    Divider,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import {
    RefreshCw,
    Search,
    Info,
    Check,
    X,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface DeletedRow {
    type: 'maintenance' | 'repair';
    asset_code: string;
    asset_name: any;
    storage_dept: string;
    storage_area: string;
    date: string | null;
    submitter: string;
    cancel: any;
    '2nd_level'?: boolean;
    '3rd_level'?: boolean;
    _raw?: any;
    _rows?: any[]; // For grouped repairs
}

type Order = 'asc' | 'desc';

interface HeadCell {
    id: keyof DeletedRow;
    label: string;
    numeric: boolean;
    sortable?: boolean;
    align?: 'left' | 'center' | 'right';
}

const headCells = (t: any): HeadCell[] => [
    { id: 'type', numeric: false, label: t('Task'), sortable: true, align: 'left' },
    { id: 'date', numeric: false, label: t('Date'), sortable: true, align: 'center' },
    { id: 'asset_name', numeric: false, label: t('Equipment name'), sortable: true, align: 'left' },
    { id: 'submitter', numeric: false, label: t('Submitter'), sortable: true, align: 'center' },
    { id: 'cancel', numeric: false, label: t('Reason'), sortable: true, align: 'center' },
];

interface EnhancedTableProps {
    onRequestSort: (event: React.MouseEvent<unknown>, property: keyof DeletedRow) => void;
    order: Order;
    orderBy: string;
    t: any;
}

function EnhancedTableHead(props: EnhancedTableProps) {
    const { order, orderBy, onRequestSort, t } = props;
    const createSortHandler = (property: keyof DeletedRow) => (event: React.MouseEvent<unknown>) => {
        onRequestSort(event, property);
    };

    return (
        <TableHead>
            <TableRow>
                <TableCell align="center" width={50}>#</TableCell>
                {headCells(t).map((headCell) => (
                    <TableCell
                        key={headCell.id}
                        align={headCell.align || (headCell.numeric ? 'right' : 'left')}
                        sortDirection={orderBy === headCell.id ? order : false}
                        sx={{ fontWeight: 'bold', bgcolor: '#f5f5f5' }}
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

function getComparator<T>(
    order: Order,
    orderBy: keyof T,
): (a: T, b: T) => number {
    return order === 'desc'
        ? (a, b) => descendingComparator(a, b, orderBy)
        : (a, b) => -descendingComparator(a, b, orderBy);
}

export default function TblDeletedDataPage() {
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const { user: activeUser } = useAuth();

    const [search, setSearch] = useState('');
    const [isReloading, setIsReloading] = useState(false);
    const [deletedData, setDeletedData] = useState<DeletedRow[]>([]);
    const [infoCancelDialog, setInfoCancelDialog] = useState(false);
    const [cancelInfo, setCancelInfo] = useState<any>(null);

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [order, setOrder] = useState<Order>('desc');
    const [orderBy, setOrderBy] = useState<keyof DeletedRow>('date');
    const searchTimer = React.useRef<any>(null);

    const safeJsonParse = (val: any, fallback: any = null) => {
        if (val === null || val === undefined) return fallback;
        if (typeof val === 'object') return val;
        if (typeof val === 'string') {
            try {
                return JSON.parse(val);
            } catch (e) {
                return fallback;
            }
        }
        return fallback;
    };

    const findLevelMaintenance = (list: any) => {
        if (!list) return false;
        const parsed = typeof list === 'string' ? safeJsonParse(list, []) : list;
        if (!Array.isArray(parsed) || parsed.length === 0) return false;
        return parsed.some((t: any) => t.type === 'maintenance');
    };

    const getDeletedData = async (searchVal?: string) => {
        try {
            setIsReloading(true);
            const payload = { search: (searchVal !== undefined ? searchVal : search).trim() };
            const res: any = await backend.post('/ems/getDeletedData', payload);

            if (!res?.success) {
                setDeletedData([]);
                return;
            }

            // 1. Maintenance deleted
            const maintenanceRows = (res.maintenance_deleted || []).map((r: any) => ({
                type: 'maintenance',
                asset_code: r.asset_code,
                asset_name: safeJsonParse(r.asset_name) || r.asset_name,
                storage_dept: r.storage_dept,
                storage_area: r.storage_area,
                date: r.updated_at || r.created_at || null,
                submitter: r.submitter || '-',
                cancel: safeJsonParse(r.cancel),
                '2nd_level': findLevelMaintenance(r['2nd_maintenance']),
                '3rd_level': findLevelMaintenance(r['3rd_maintenance']),
                _raw: {
                    ...r,
                    '2nd_maintenance': safeJsonParse(r['2nd_maintenance'], []),
                    '3rd_maintenance': safeJsonParse(r['3rd_maintenance'], []),
                },
            }));

            // 2. Repair deleted (GROUP)
            const repairMap = new Map<string, DeletedRow>();
            for (const r of res.repair_deleted || []) {
                const key = r.asset_code || '(unknown)';
                if (!repairMap.has(key)) {
                    repairMap.set(key, {
                        type: 'repair',
                        asset_code: r.asset_code,
                        asset_name: safeJsonParse(r.asset_name) || r.asset_name,
                        storage_dept: r.storage_dept,
                        storage_area: r.storage_area,
                        date: r.updated_at || r.created_at || null,
                        submitter: r.submitter || '-',
                        cancel: safeJsonParse(r.cancel),
                        _rows: [],
                    });
                }
                const g = repairMap.get(key)!;
                // Parse items in the repair group for clean hydration
                g._rows!.push({
                    ...r,
                    asset_name: safeJsonParse(r.asset_name) || r.asset_name,
                    part_name: safeJsonParse(r.part_name) || r.part_name,
                    cancel: safeJsonParse(r.cancel),
                });

                const dNew = r.updated_at || r.created_at || null;
                if (dNew && (!g.date || new Date(dNew).getTime() > new Date(g.date).getTime())) {
                    g.date = dNew;
                }
            }
            const repairRows = Array.from(repairMap.values());

            setDeletedData([...maintenanceRows, ...repairRows]);
            setPage(0);
        } catch (err) {
            console.error('getDeletedData error:', err);
            setDeletedData([]);
        } finally {
            setIsReloading(false);
        }
    };

    useEffect(() => {
        getDeletedData();
    }, []);

    const handleRequestSort = (
        event: React.MouseEvent<unknown>,
        property: keyof DeletedRow,
    ) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const getAssetNameByLanguage = (assetName: any) => {
        if (!assetName) return '';
        if (typeof assetName === 'string') return assetName;
        if (typeof assetName === 'object') {
            return assetName[locale] || assetName.en || '';
        }
        return '';
    };

    const hasRepairItem = (list: any[]) => {
        if (!Array.isArray(list) || list.length === 0) return false;
        return list.some((t: any) => t.type === 'repair' || t.type === null);
    };

    const showInfoCancel = (cancelRaw: any) => {
        setCancelInfo(cancelRaw);
        setInfoCancelDialog(true);
    };

    const goToMaintenance = (item: any) => {
        localStorage.setItem('ems:selectedAsset', JSON.stringify(item));
        router.push('/maintenance');
    };

    const goToRepair = (groupRow: DeletedRow) => {
        const payload = { ...groupRow, tasksCount: groupRow._rows?.length };
        localStorage.setItem('ems:selectedAsset', JSON.stringify(payload));
        router.push('/repair');
    };

    const getDisplayType = (item: DeletedRow) => {
        if (item.type === 'maintenance') {
            if (item['3rd_level']) return t('3rd level maintenance');
            if (item['2nd_level']) return t('2nd level maintenance');
            return t('Maintenance');
        }
        return t('Repair');
    };

    const getChipColor = (item: DeletedRow) => {
        if (item.type === 'repair') return 'warning';
        if (item['3rd_level']) return 'error';
        return 'primary';
    };

    const visibleRows = React.useMemo(
        () =>
            [...deletedData]
                .sort(getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
        [deletedData, order, orderBy, page, rowsPerPage],
    );

    return (
        <PageLayout>
            <Box sx={{ p: 1 }}>
                <Card sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                    <Box sx={{
                        p: 1,
                        bgcolor: 'primary.main',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2,
                        px: 2
                    }}>
                        <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
                            {t('Deleted Data')}
                        </Typography>

                        <TextField
                            size="small"
                            placeholder={t('Search')}
                            value={search}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSearch(val);
                                clearTimeout(searchTimer.current);
                                searchTimer.current = setTimeout(() => {
                                    getDeletedData(val);
                                }, 300);
                            }}
                            onKeyPress={(e) => e.key === 'Enter' && getDeletedData()}
                            sx={{
                                bgcolor: 'white',
                                borderRadius: 1,
                                width: { xs: '100%', sm: 280 },
                                '& .MuiOutlinedInput-root': { height: 35 }
                            }}
                            InputProps={{
                                startAdornment: <Search size={16} style={{ marginRight: 8, color: '#666' }} />,
                                endAdornment: search && (
                                    <IconButton
                                        size="small"
                                        onClick={() => {
                                            setSearch('');
                                            // Trigger reload with empty search
                                            const payload = { search: '' };
                                            backend.post('/ems/getDeletedData', payload).then((res: any) => {
                                                if (res?.success) {
                                                    // This is a bit duplicative but ensures immediate UI update
                                                    // Alternatively, just let the next useEffect or manual trigger handle it
                                                    // But immediate reload is better for UX
                                                    getDeletedData();
                                                }
                                            });
                                        }}
                                        sx={{ color: '#999' }}
                                    >
                                        <X size={14} />
                                    </IconButton>
                                )
                            }}
                        />

                        <Button
                            variant="contained"
                            color="inherit"
                            size="small"
                            onClick={() => getDeletedData()}
                            startIcon={isReloading ? <CircularProgress size={16} color="inherit" /> : <RefreshCw size={16} />}
                            sx={{ color: 'primary.main', textTransform: 'none', height: 35 }}
                        >
                            {t('Reload')}
                        </Button>
                    </Box>

                    <TableContainer component={Paper} sx={{ maxHeight: '70vh' }}>
                        <Table stickyHeader size="small">
                            <EnhancedTableHead
                                order={order}
                                orderBy={orderBy as string}
                                onRequestSort={handleRequestSort}
                                t={t}
                            />
                            <TableBody>
                                {visibleRows.map((item, index) => (
                                    <TableRow key={index} sx={{ bgcolor: index % 2 === 0 ? '#fff' : '#f9f9f9', '&:hover': { bgcolor: '#f1f1f1' } }}>
                                        <TableCell align="center">{page * rowsPerPage + index + 1}</TableCell>
                                        <TableCell>
                                            <Chip
                                                label={getDisplayType(item)}
                                                size="small"
                                                color={getChipColor(item)}
                                                onClick={() => item.type === 'maintenance' ? goToMaintenance(item._raw) : goToRepair(item)}
                                                sx={{ cursor: 'pointer', fontWeight: 'bold', textTransform: 'capitalize' }}
                                            />
                                        </TableCell>
                                        <TableCell align="center">{item.date ? new Date(item.date).toLocaleDateString() : '-'}</TableCell>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>{getAssetNameByLanguage(item.asset_name)}</TableCell>
                                        <TableCell align="center">{item.submitter}</TableCell>
                                        <TableCell align="center">
                                            {item.cancel && (
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                                                    <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>
                                                        {item.cancel.reason}
                                                    </Typography>
                                                    <IconButton size="small" onClick={() => showInfoCancel(item.cancel)}>
                                                        <Info size={16} color="#666" />
                                                    </IconButton>
                                                </Box>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {visibleRows.length === 0 && !isReloading && (
                                    <TableRow>
                                        <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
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
                        count={deletedData.length}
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

            {/* Cancel Info Dialog */}
            <Dialog open={infoCancelDialog} onClose={() => setInfoCancelDialog(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 'bold', bgcolor: '#f5f5f5' }}>{t('Cancel Information')}</DialogTitle>
                <DialogContent sx={{ mt: 2 }}>
                    {cancelInfo && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                            <Box>
                                <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', display: 'block', mb: 0.5 }}>{t('Who')}:</Typography>
                                <Typography variant="body1" sx={{ p: 1, bgcolor: '#f9f9f9', borderRadius: 1 }}>{cancelInfo.who || '-'}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', display: 'block', mb: 0.5 }}>{t('When')}:</Typography>
                                <Typography variant="body1" sx={{ p: 1, bgcolor: '#f9f9f9', borderRadius: 1 }}>{cancelInfo.when || '-'}</Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 'bold', display: 'block', mb: 0.5 }}>{t('Reason')}:</Typography>
                                <Typography variant="body1" sx={{ p: 1, bgcolor: '#f9f9f9', borderRadius: 1, whiteSpace: 'pre-wrap' }}>{cancelInfo.reason || '-'}</Typography>
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2, bgcolor: '#f5f5f5' }}>
                    <Button variant="contained" onClick={() => setInfoCancelDialog(false)}>{t('Close')}</Button>
                </DialogActions>
            </Dialog>
        </PageLayout>
    );
}
