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

export default function TblDeletedDataPage() {
    const t = useTranslations();
    const locale = useLocale();
    const { user: activeUser } = useAuth();

    const [search, setSearch] = useState('');
    const [isReloading, setIsReloading] = useState(false);
    const [maintenanceData, setMaintenanceData] = useState<MaintenanceRow[]>([]);
    const [infoCancelDialog, setInfoCancelDialog] = useState(false);
    const [cancelInfo, setCancelInfo] = useState<any>(null);

    const getDataDeleted = async () => {
        try {
            setIsReloading(true);
            const payload = { search: search.trim() };
            const res: any = await backend.post('/ems/getDataMaintenance', payload);

            if (res?.success) {
                const processed = (Array.isArray(res.data) ? res.data : [])
                    .map((item: any) => {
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
                    })
                    .filter((item: any) => !!item.cancel); // Filter for only canceled items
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
        if (activeUser?.role !== 'admin') {
            // Usually PageLayout handles role protection via menu, 
            // but we can add an extra check here if needed.
        }
        getDataDeleted();
    }, [activeUser]);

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

    const showInfoCancel = (cancelRaw: any) => {
        try {
            setCancelInfo(typeof cancelRaw === 'string' ? JSON.parse(cancelRaw) : cancelRaw);
            setInfoCancelDialog(true);
        } catch (e) {
            console.error('Invalid cancel JSON:', cancelRaw);
        }
    };

    return (
        <PageLayout>
            <Box sx={{ p: 3 }}>
                <Card>
                    <Box sx={{
                        p: 2,
                        bgcolor: 'error.main', // Red for deleted data
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 2
                    }}>
                        <Typography variant="h6" sx={{ flexGrow: 1 }}>
                            {t('Deleted Data')}
                        </Typography>

                        <TextField
                            size="small"
                            placeholder={t('Search')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && getDataDeleted()}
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
                            onClick={getDataDeleted}
                            startIcon={isReloading ? <CircularProgress size={16} color="inherit" /> : <RefreshCw size={16} />}
                            sx={{ color: 'error.main' }}
                        >
                            {t('Reload')}
                        </Button>
                    </Box>

                    <TableContainer component={Paper} sx={{ maxHeight: '70vh' }}>
                        <Table stickyHeader size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell align="center" width={60}>#</TableCell>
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
                                    <TableRow key={item.id} sx={{ bgcolor: '#fff5f5' }}>
                                        <TableCell align="center">{index + 1}</TableCell>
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
                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'error.main' }}>
                                                {t('Canceled')}
                                                <IconButton size="small" onClick={() => showInfoCancel(item.cancel)}>
                                                    <Info size={16} />
                                                </IconButton>
                                            </Box>
                                        </TableCell>
                                        <TableCell align="center">{item.submitter || '-'}</TableCell>
                                    </TableRow>
                                ))}
                                {maintenanceData.length === 0 && !isReloading && (
                                    <TableRow>
                                        <TableCell colSpan={9} align="center" sx={{ py: 3 }}>
                                            {t('No data found')}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            </Box>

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
