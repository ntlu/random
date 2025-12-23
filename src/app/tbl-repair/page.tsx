'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
    Paper,
    IconButton,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    CircularProgress,
    Tooltip,
} from '@mui/material';
import {
    RefreshCw,
    Search,
    Pencil,
    Trash2,
    Info,
    ExternalLink,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface RepairRow {
    asset_code: string;
    asset_name: any;
    storage_dept: string;
    storage_area: string;
    created_at: string | null;
    last_maintenance_date: string | null;
    submitter: string;
    cancel: any;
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
    _firstRow: RepairRow;
}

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

    const getRepairData = async () => {
        try {
            setIsReloading(true);
            const payload = { search: search.trim() };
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
            const key = `${r.asset_code || '(unknown)'}|${isCancelled ? 'cancelled' : 'active'}`;

            if (!map.has(key)) {
                map.set(key, {
                    asset_code: r.asset_code,
                    asset_name: r.asset_name,
                    storage_dept: r.storage_dept,
                    storage_area: r.storage_area,
                    date: r.created_at || r.last_maintenance_date || null,
                    submitter: r.submitter || '-',
                    tasksCount: 0,
                    cancel: isCancelled,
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

        return Array.from(map.values());
    }, [raw]);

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

    return (
        <PageLayout>
            <Box sx={{ p: 3 }}>
                <Card>
                    <Box sx={{
                        p: 2,
                        bgcolor: 'primary.main',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
                    }}>
                        <Typography variant="h6" sx={{ flexGrow: 1 }}>
                            {t('Pending Repair Items')}
                        </Typography>

                        <TextField
                            size="small"
                            placeholder={t('Search')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && getRepairData()}
                            sx={{
                                bgcolor: 'white',
                                borderRadius: 1,
                                width: { xs: '100%', sm: 280 }
                            }}
                            InputProps={{
                                startAdornment: <Search size={18} style={{ marginRight: 8, color: '#666' }} />,
                            }}
                        />

                        <Button
                            variant="contained"
                            color="inherit"
                            size="small"
                            onClick={getRepairData}
                            startIcon={isReloading ? <CircularProgress size={16} color="inherit" /> : <RefreshCw size={16} />}
                            sx={{ color: 'primary.main' }}
                        >
                            {t('Reload')}
                        </Button>
                    </Box>

                    <TableContainer component={Paper} sx={{ maxHeight: '70vh' }}>
                        <Table stickyHeader size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell align="center" width={60}>#</TableCell>
                                    <TableCell align="center" width={100}>{t('Actions')}</TableCell>
                                    <TableCell align="center">{t('Date')}</TableCell>
                                    <TableCell>{t('Storage Dept')}</TableCell>
                                    <TableCell align="center">{t('Storage Area')}</TableCell>
                                    <TableCell>{t('Equipment Name')}</TableCell>
                                    <TableCell align="center">{t('Fixing tasks')}</TableCell>
                                    <TableCell align="center">{t('Status')}</TableCell>
                                    <TableCell align="center">{t('Accepted')}</TableCell>
                                    <TableCell align="center">{t('Submitter')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {grouped.map((item, index) => (
                                    <TableRow
                                        key={`${item.asset_code}-${item.cancel}`}
                                        sx={{
                                            bgcolor: item.cancel ? '#f5f5f5' : 'inherit',
                                            fontStyle: item.cancel ? 'italic' : 'normal'
                                        }}
                                    >
                                        <TableCell align="center">{index + 1}</TableCell>
                                        <TableCell align="center">
                                            <Tooltip title={item.cancel ? t('View') : t('Edit / Fill')}>
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => goToRepair(item)}
                                                >
                                                    {item.cancel ? <ExternalLink size={18} /> : <Pencil size={18} />}
                                                </IconButton>
                                            </Tooltip>
                                            {!item.cancel && (
                                                <Tooltip title={t('Cancel')}>
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() => openDialogCancel(item)}
                                                        sx={{ ml: 1 }}
                                                    >
                                                        <Trash2 size={18} />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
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
                                        <TableCell align="center">{item._firstRow.accepted || '-'}</TableCell>
                                        <TableCell align="center">{item.submitter}</TableCell>
                                    </TableRow>
                                ))}
                                {grouped.length === 0 && !isReloading && (
                                    <TableRow>
                                        <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                                            {t('No data found')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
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
