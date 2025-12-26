'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    Box,
    Card,
    Typography,
    TextField,
    Button,
    Grid,
    Autocomplete,
    ToggleButton,
    ToggleButtonGroup,
    Divider,
    IconButton,
    Paper,
    CircularProgress,
    Snackbar,
    Alert,
    Tooltip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
} from '@mui/material';
import {
    ArrowLeft,
    QrCode,
    Camera,
    Upload,
    X,
    Plus,
    Check,
    Wrench,
    Mic,
    PlusCircle,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/navigation';
import PageLayout from '@/components/PageLayout';
import backend from '@/lib/axios';
import { useAuth } from '@/hooks/useAuth';

interface Asset {
    asset_no: string;
    item_no: string;
    name_s: string;
    name_e: string;
    name_t: string;
    belong_dept?: string;
    storage_department?: string;
    area_code?: string;
    category_main?: string;
    category_middle?: string;
    category_sub?: string;
    [key: string]: any;
}

interface MaintenanceTask {
    vi: string;
    en: string;
    cn: string;
    state: 'maintenance' | 'repair' | null;
}

export default function MaintenancePage() {
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const { user: activeUser } = useAuth();

    const [showForm, setShowForm] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<Asset[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

    const [form, setForm] = useState({
        assetCode: '',
        assetNumber: '',
        assetName: {} as any,
        categoryMain: '',
        categoryMiddle: '',
        categorySub: '',
        storageDept: '',
        storageArea: '',
        status: 'in-use',
        lastMaintenance: '',
        photo: null as Blob | null,
        actions: '' as 'secondary' | 'tertiary' | '',
        spec: '',
        standard: '',
        maker: '',
        model: '',
        serialNumber: '',
        manageDept: '',
        inspectionDate: '',
        nextInspection: '',
        note: '',
    });

    const [previewUrl, setPreviewUrl] = useState('');
    const [secondaryTasks, setSecondaryTasks] = useState<MaintenanceTask[]>([]);
    const [tertiaryTasks, setTertiaryTasks] = useState<MaintenanceTask[]>([]);

    const [adding, setAdding] = useState({ secondary: false, tertiary: false });
    const [newItem, setNewItem] = useState({ secondary: '', tertiary: '' });

    const [departments, setDepartments] = useState<string[]>([]);
    const [areasByDept, setAreasByDept] = useState<Record<string, string[]>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [snackbar, setSnackbar] = useState({ show: false, msg: '', severity: 'info' as 'info' | 'success' | 'warning' | 'error' });

    const searchTimer = useRef<any>(null);
    const [isRecording, setIsRecording] = useState(false);
    const [recognition, setRecognition] = useState<any>(null);

    const areasForSelectedDept = useMemo(() => {
        return areasByDept[form.storageDept] || [];
    }, [form.storageDept, areasByDept]);

    const getDeptAndAreaList = async () => {
        try {
            const res: any = await backend.get('/ems/getDeptAndAreaList');
            if (res?.success) {
                setDepartments(res.depts || []);
                setAreasByDept(res.areasByDept || {});
            }
        } catch (err) {
            console.error('getDeptAndAreaList error:', err);
        }
    };

const getMaintenanceType = async () => {
  try {
    const res: any = await backend.get('/ems/getMaintenanceType');

    if (res?.success && Array.isArray(res.data)) {
      const secondary: any[] = [];
      const tertiary: any[] = [];

      res.data.forEach((item: any) => {
        // ---- 2nd level ----
        if (item['2nd_level_maintenance']) {
          try {
            const parsed = JSON.parse(item['2nd_level_maintenance']);
            if (Array.isArray(parsed)) {
              parsed.forEach((t: any) => {
                secondary.push({
                  vi: t.vi || '',
                  en: t.en || '',
                  cn: t.cn || '',
                  state: null,
                });
              });
            }
          } catch (e) {
            console.error('Parse 2nd_level_maintenance error', e);
          }
        }

        // ---- 3rd level ----
        if (item['3rd_level_maintenance']) {
          try {
            const parsed = JSON.parse(item['3rd_level_maintenance']);
            if (Array.isArray(parsed)) {
              parsed.forEach((t: any) => {
                tertiary.push({
                  vi: t.vi || '',
                  en: t.en || '',
                  cn: t.cn || '',
                  state: null,
                });
              });
            }
          } catch (e) {
            console.error('Parse 3rd_level_maintenance error', e);
          }
        }
      });

      setSecondaryTasks(secondary);
      setTertiaryTasks(tertiary);

      console.log('setSecondaryTasks', secondary);
      console.log('setTertiaryTasks', tertiary);
    }
  } catch (err) {
    console.error('getMaintenanceType error:', err);
  }
};

    useEffect(() => {
        getDeptAndAreaList();
        getMaintenanceType();
        hydrateFromLocalStorage();
        initSTT();
    }, []);

    const initSTT = () => {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) return;
        const recognizer = new SR();
        recognizer.continuous = true;
        recognizer.interimResults = false;
        recognizer.lang = locale === 'vi' ? 'vi-VN' : (locale === 'cn' ? 'zh-CN' : 'en-US');

        recognizer.onresult = (e: any) => {
            const last = e.results.length - 1;
            const text = e.results[last][0].transcript;
            setForm(prev => ({ ...prev, note: (prev.note || '') + ' ' + text }));
        };

        recognizer.onend = () => {
            if (isRecording) recognizer.start();
        };

        setRecognition(recognizer);
    };

    const toggleSTT = () => {
        if (!recognition) {
            notify(t('Speech recognition not supported'), 'warning');
            return;
        }

        if (isRecording) {
            recognition.stop();
            setIsRecording(false);
        } else {
            recognition.start();
            setIsRecording(true);
        }
    };

    const hydrateFromLocalStorage = () => {
        try {
            const stored = localStorage.getItem('ems:selectedAsset');
            if (stored) {
                const item = JSON.parse(stored);
                if (item.asset_code) {
                    fillFormFromAsset(item);
                    setShowForm(true);
                    if (item.id) {
                        // If we need to fetch existing maintenance data
                        // getDataMaintenanceById(item.id);
                    }
                }
            }
        } catch (e) {
            console.error('hydrateFromLocalStorage error', e);
        }
    };

    const fillFormFromAsset = (asset: any) => {
        setForm(prev => ({
            ...prev,
            assetCode: asset.asset_no || asset.asset_code || '',
            assetNumber: asset.item_no || asset.asset_number || '',
            assetName: asset.asset_name || { vi: asset.name_s, en: asset.name_e, cn: asset.name_t },
            categoryMain: asset.category_main || asset.category_main_en || '',
            categoryMiddle: asset.category_middle || asset.category_middle_en || '',
            categorySub: asset.category_sub || asset.category_sub_en || '',
            storageDept: asset.belong_dept || asset.storage_dept || '',
            storageArea: asset.area_code || asset.storage_area || '',
            status: asset.status || 'in-use',
            lastMaintenance: asset.last_maintenance_date || '',
            spec: asset.spec || '',
            standard: asset.standard || '',
            maker: asset.maker || '',
            model: asset.model || '',
            serialNumber: asset.serial_number || '',
            manageDept: asset.manage_dept || '',
            inspectionDate: new Date().toISOString().split('T')[0],
            nextInspection: '',
            note: '',
        }));
    };

    const onSearchEquipment = (val: string) => {
        setSearchQuery(val);
        clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(async () => {
            const q = val.trim();
            if (q.length < 2) {
                setSearchResults([]);
                return;
            }
            setSearchLoading(true);
            try {
                const res: any = await backend.get('/ems/getEquipmentDataBySearch', { params: { search: q } });
                setSearchResults(Array.isArray(res?.data) ? res.data : []);
            } catch (e) {
                console.error(e);
            } finally {
                setSearchLoading(false);
            }
        }, 300);
    };

    const handleSelectAsset = (asset: Asset | null) => {
        setSelectedAsset(asset);
        if (asset) fillFormFromAsset(asset);
    };

    const onConfirmAsset = () => {
        if (!form.assetCode) {
            notify(t('Please select an Asset Number'), 'warning');
            return;
        }
        setShowForm(true);
    };

    const resizeImage = (file: File, maxW = 1024, maxH = 768, quality = 0.85): Promise<{ blob: Blob, dataUrl: string }> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
                const { width, height } = img;
                const ratio = Math.min(maxW / width, maxH / height, 1);
                const w = Math.round(width * ratio);
                const h = Math.round(height * ratio);
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, w, h);
                canvas.toBlob((blob) => {
                    if (!blob) return reject(new Error('toBlob failed'));
                    const dataUrl = canvas.toDataURL('image/jpeg', quality);
                    URL.revokeObjectURL(url);
                    resolve({ blob, dataUrl });
                }, 'image/jpeg', quality);
            };
            img.onerror = reject;
            img.src = url;
        });
    };

    const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const { blob, dataUrl } = await resizeImage(file);
            setForm({ ...form, photo: blob });
            setPreviewUrl(dataUrl);
        } catch (err) {
            console.error(err);
            notify(t('Failed to process the image'), 'error');
        }
    };

    const setTaskStatus = (level: 'secondary' | 'tertiary', idx: number, state: 'maintenance' | 'repair') => {
        if (level === 'secondary') {
            const newTasks = [...secondaryTasks];
            newTasks[idx].state = newTasks[idx].state === state ? null : state;
            setSecondaryTasks(newTasks);
        } else {
            const newTasks = [...tertiaryTasks];
            newTasks[idx].state = newTasks[idx].state === state ? null : state;
            setTertiaryTasks(newTasks);
        }
    };

    const saveCustomTask = (level: 'secondary' | 'tertiary') => {
        const text = newItem[level].trim();
        if (!text) return;
        const task: MaintenanceTask = { vi: text, en: text, cn: text, state: null };
        if (level === 'secondary') setSecondaryTasks([...secondaryTasks, task]);
        else setTertiaryTasks([...tertiaryTasks, task]);
        setNewItem({ ...newItem, [level]: '' });
        setAdding({ ...adding, [level]: false });
    };

    const onSave = async () => {
        setIsSaving(true);
        try {
            const payload = {
                submitter: activeUser ? `${activeUser.username} - ${activeUser.name}` : '',
                asset: {
                    assetCode: form.assetCode,
                    assetNumber: form.assetNumber,
                    assetName: form.assetName,
                    categoryMain: form.categoryMain,
                    categoryMiddle: form.categoryMiddle,
                    categorySub: form.categorySub,
                    storageDept: form.storageDept,
                    storageArea: form.storageArea,
                    spec: form.spec,
                    standard: form.standard,
                    maker: form.maker,
                    model: form.model,
                    serialNumber: form.serialNumber,
                },
                status: form.status,
                lastMaintenance: form.lastMaintenance,
                inspectionDate: form.inspectionDate,
                nextInspection: form.nextInspection,
                manageDept: form.manageDept,
                note: form.note,
                secondaryTasks: secondaryTasks.filter(t => t.state),
                tertiaryTasks: tertiaryTasks.filter(t => t.state),
            };

            const res: any = await backend.post('/ems/saveMaintenanceRequest', payload);
            if (res?.success) {
                notify(t('Saved successfully'), 'success');
                router.push('/tbl-maintenance');
            } else {
                notify(t('Save failed'), 'error');
            }
        } catch (e) {
            console.error(e);
            notify(t('Save error'), 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const notify = (msg: string, severity: 'info' | 'success' | 'warning' | 'error' = 'info') => {
        setSnackbar({ show: true, msg, severity });
    };

    const getLocalizedText = (input: any) => {
        if (!input) return '';
        if (typeof input === 'string') return input;
        return input[locale] || input.en || '';
    };

    return (
        <PageLayout>
            <Box sx={{ p: { xs: 2, md: 2 } }}>
                {!showForm ? (
                    <Box sx={{ textAlign: 'center', py: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 3, mr:5 }}>
                                <IconButton onClick={() => router.push('/dashboard')} sx={{ mr: 2, mb: 2 }}>
                                <ArrowLeft strokeWidth={2.5} color="#000"/>
                            </IconButton>
                        <Typography variant="h3" gutterBottom>{t('Maintenance')}</Typography>
                        </Box>
                        <Box
                            sx={{
                                mb: 3,
                                display: 'flex',
                                justifyContent: 'center', // căn giữa toàn khối
                            }}
                        >
                            <Box
                                sx={{
                                    border: '2px solid #ccc',
                                    borderRadius: '12px',
                                    p: 0,
                                    bgcolor: '#fafafa',
                                    display: 'inline-flex', // 🔑 chỉ ôm nội dung
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <QrCode size={150} style={{ opacity: 0.5 }} />
                            </Box>
                        </Box>
                        <Button
                            variant="contained"
                            color="warning"
                            sx={{ mb: 3, px: 4 }}
                            onClick={() => alert('QR Scanner not implemented')}
                        >
                            {t('Scan QR')}
                        </Button>

                        <Autocomplete
                            options={searchResults}
                            getOptionLabel={(option) => option.asset_no}
                            loading={searchLoading}
                            onInputChange={(_, val) => onSearchEquipment(val)}
                            onChange={(_, val) => handleSelectAsset(val)}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label={t('Search Asset Number')}
                                    sx={{ maxWidth: 400, mx: 'auto', mb: 4 }}
                                />
                            )}
                        />

                        <Box>
                            <Button variant="contained" onClick={onConfirmAsset}>
                                {t('Confirm')}
                            </Button>
                        </Box>
                    </Box>
                ) : (

                    
                    <Card sx={{ p: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <IconButton onClick={() => setShowForm(false)} sx={{ mr: 2 }}>
                                <ArrowLeft strokeWidth={2.5} color="#000"/>
                            </IconButton>
                            <Typography variant="h5">{t('Maintenance Registration')}</Typography>
                        </Box>

                        <Grid container spacing={3}>
                            {/* Asset Info Card */}
                            <Grid size={{ xs: 12, md: 8 }}>
                                <Paper variant="outlined" sx={{ p: 2, bgcolor: '#fafafa' }}>
                                    <Grid container spacing={1}>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Asset Number')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1" sx={{ fontWeight: 'bold' }}>{form.assetCode || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Item Number')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.assetNumber || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Equipment Name')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{getLocalizedText(form.assetName) || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Spec')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.spec || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Standard Info')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.standard || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Manufacturer')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.maker || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Model')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.model || '-'}</Typography></Grid>
                                        <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Serial Number')}:</Typography></Grid>
                                        <Grid size={{ xs: 7 }}><Typography variant="body1">{form.serialNumber || '-'}</Typography></Grid>
                                    </Grid>
                                </Paper>
                            </Grid>

                            {/* Storage Selections */}
                            <Grid size={{ xs: 12, md: 4 }}>
                                <Autocomplete
                                    options={departments}
                                    value={form.storageDept}
                                    onChange={(_, v) => setForm({ ...form, storageDept: v || '' })}
                                    renderInput={(params) => <TextField {...params} label={t('Storage Department')} size="small" sx={{ mb: 2 }} />}
                                />
                                <Autocomplete
                                    options={areasForSelectedDept}
                                    value={form.storageArea}
                                    onChange={(_, v) => setForm({ ...form, storageArea: v || '' })}
                                    renderInput={(params) => <TextField {...params} label={t('Storage Area')} size="small" sx={{ mb: 2 }} />}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                    fullWidth
                                    type="date"
                                    label={t('Maintenance Date')}
                                    InputLabelProps={{ shrink: true }}
                                    value={form.inspectionDate}
                                    onChange={(e) => setForm({ ...form, inspectionDate: e.target.value })}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <TextField
                                    fullWidth
                                    type="date"
                                    label={t('Next Maintenance')}
                                    InputLabelProps={{ shrink: true }}
                                    value={form.nextInspection}
                                    onChange={(e) => setForm({ ...form, nextInspection: e.target.value })}
                                />
                            </Grid>

                            {/* Secondary Maintenance Table */}
                            <Grid size={{ xs: 12 }}>
                                <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                                    {t('2nd Maintenance Items')}
                                </Typography>
                                <TableContainer component={Paper} variant="outlined">
                                    <Table size="small">
                                        <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                                            <TableRow>
                                                <TableCell sx={{ width: '60%' }}>{t('Item Description')}</TableCell>
                                                <TableCell align="center">{t('Status Maintenance')}</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {secondaryTasks.map((task, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell>{getLocalizedText(task)}</TableCell>
                                                    <TableCell align="center">
                                                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                                                            <Button
                                                                size="small"
                                                                variant={task.state === 'maintenance' ? 'contained' : 'outlined'}
                                                                color="success"
                                                                onClick={() => setTaskStatus('secondary', idx, 'maintenance')}
                                                            >
                                                                {t('Normal')}
                                                            </Button>
                                                            <Button
                                                                size="small"
                                                                variant={task.state === 'repair' ? 'contained' : 'outlined'}
                                                                color="error"
                                                                onClick={() => setTaskStatus('secondary', idx, 'repair')}
                                                            >
                                                                {t('Repair')}
                                                            </Button>
                                                        </Box>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            <TableRow>
                                                <TableCell colSpan={2}>
                                                    {adding.secondary ? (
                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                            <TextField
                                                                size="small"
                                                                fullWidth
                                                                placeholder={t('Enter task name')}
                                                                value={newItem.secondary}
                                                                onChange={(e) => setNewItem({ ...newItem, secondary: e.target.value })}
                                                                autoFocus
                                                            />
                                                            <Button variant="contained" onClick={() => saveCustomTask('secondary')}>{t('Add')}</Button>
                                                            <Button onClick={() => setAdding({ ...adding, secondary: false })}>{t('Cancel')}</Button>
                                                        </Box>
                                                    ) : (
                                                        <Button startIcon={<PlusCircle size={18} />} onClick={() => setAdding({ ...adding, secondary: true })}>
                                                            {t('Add task')}
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Grid>

                            {/* Tertiary Maintenance Table */}
                            <Grid size={{ xs: 12, md: 6 }}>
                                <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 'bold', color: 'primary.main' }}>
                                    {t('3rd Maintenance Items')}
                                </Typography>
                                <TableContainer component={Paper} variant="outlined">
                                    <Table size="small">
                                        <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                                            <TableRow>
                                                <TableCell>{t('Item Description')}</TableCell>
                                                <TableCell align="center">{t('Status Maintenance')}</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {tertiaryTasks.map((task, idx) => (
                                                <TableRow key={idx}>
                                                    <TableCell>{getLocalizedText(task)}</TableCell>
                                                    <TableCell align="center">
                                                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                                                            <Button
                                                                size="small"
                                                                variant={task.state === 'maintenance' ? 'contained' : 'outlined'}
                                                                color="success"
                                                                onClick={() => setTaskStatus('tertiary', idx, 'maintenance')}
                                                            >
                                                                {t('Normal')}
                                                            </Button>
                                                            <Button
                                                                size="small"
                                                                variant={task.state === 'repair' ? 'contained' : 'outlined'}
                                                                color="error"
                                                                onClick={() => setTaskStatus('tertiary', idx, 'repair')}
                                                            >
                                                                {t('Repair')}
                                                            </Button>
                                                        </Box>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            <TableRow>
                                                <TableCell colSpan={2}>
                                                    {adding.tertiary ? (
                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                            <TextField
                                                                size="small"
                                                                fullWidth
                                                                placeholder={t('Enter task name')}
                                                                value={newItem.tertiary}
                                                                onChange={(e) => setNewItem({ ...newItem, tertiary: e.target.value })}
                                                                autoFocus
                                                            />
                                                            <Button variant="contained" onClick={() => saveCustomTask('tertiary')}>{t('Add')}</Button>
                                                            <Button onClick={() => setAdding({ ...adding, tertiary: false })}>{t('Cancel')}</Button>
                                                        </Box>
                                                    ) : (
                                                        <Button startIcon={<PlusCircle size={18} />} onClick={() => setAdding({ ...adding, tertiary: true })}>
                                                            {t('Add task')}
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </Grid>

                            <Grid size={{ xs: 12, md: 6 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', mt: 2, mb: 1 }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>{t('Note')}</Typography>
                                    <IconButton
                                        color={isRecording ? 'error' : 'default'}
                                        onClick={toggleSTT}
                                        sx={{ ml: 1 }}
                                    >
                                        <Mic />
                                    </IconButton>
                                </Box>
                                {/* <TextField
                                    fullWidth
                                    multiline
                                    rows={10}
                                    placeholder={t('Please describe the maintenance details')}
                                    value={form.note}
                                    onChange={(e) => setForm({ ...form, note: e.target.value })}
                                /> */}
                            </Grid>

                            <Grid size={{ xs: 12 }} sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                                <Button startIcon={<ArrowLeft />} onClick={() => setShowForm(false)}>{t('Back')}</Button>
                                <Button
                                    variant="contained"
                                    onClick={onSave}
                                    disabled={isSaving}
                                    sx={{ px: 6 }}
                                >
                                    {isSaving ? <CircularProgress size={24} color="inherit" /> : t('Save')}
                                </Button>
                            </Grid>
                        </Grid>
                    </Card>
                )}
            </Box>

            <Snackbar
                open={snackbar.show}
                autoHideDuration={4000}
                onClose={() => setSnackbar({ ...snackbar, show: false })}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, show: false })}>
                    {snackbar.msg}
                </Alert>
            </Snackbar>
        </PageLayout>
    );
}
