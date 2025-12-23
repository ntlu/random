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
    Paper,
    IconButton,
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
    Check,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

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

    const getDataMaintenance = async () => {
        try {
            setIsReloading(true);
            const payload = { search: search.trim() };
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
                            {t('Maintenance Data')}
                        </Typography>

                        <TextField
                            size="small"
                            placeholder={t('Search')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && getDataMaintenance()}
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
                            onClick={getDataMaintenance}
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
                                    <TableCell align="center">{t('Previous repair date')}</TableCell>
                                    <TableCell>{t('Asset Number')}</TableCell>
                                    <TableCell>{t('Asset Name')}</TableCell>
                                    <TableCell align="center">{t('2nd Maintenance')}</TableCell>
                                    <TableCell align="center">{t('3rd Maintenance')}</TableCell>
                                    <TableCell align="center">{t('Status')}</TableCell>
                                    <TableCell align="center">{t('Status Maintenance')}</TableCell>
                                    <TableCell align="center">{t('Submitter')}</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {maintenanceData.map((item, index) => (
                                    <TableRow key={item.id}>
                                        <TableCell align="center">{index + 1}</TableCell>
                                        <TableCell align="center">
                                            <Tooltip title={t('Edit / Fill')}>
                                                <IconButton
                                                    size="small"
                                                    color="primary"
                                                    onClick={() => goToMaintenance(item)}
                                                >
                                                    <Pencil size={18} />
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
                                        <TableCell>{item.asset_code || '-'}</TableCell>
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
                                {maintenanceData.length === 0 && !isReloading && (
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
