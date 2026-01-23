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
    TextareaAutosize,
    Paper,
    CircularProgress,
    Snackbar,
    Alert,
    Tooltip,
} from '@mui/material';
import {
    ArrowLeft,
    QrCode,
    Mic,
    PlusCircle,
    Trash2,
    Camera,
    Upload,
    X,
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
    [key: string]: any;
}

interface PartItem {
    partNo: string;
    partName: any;
    partType: 'consumable' | 'replaceable' | 'both';
    reason: 'damage' | 'aging' | null;
    qty: string;
    lastMaintenance: string;
    needReplace: boolean;
    note: string;
    file: Blob | null;
    previewUrl: string;
    searchQuery: string;
    searchItemsPart: any[];
    searchLoading: boolean;
    id?: string | number | null;
}

export default function RepairPage() {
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
        storageDept: '',
        storageArea: '',
        lastMaintenance: '',
        fixingType: 'Normal fixing' as 'Normal fixing' | 'Replace parts',
        note: '',
        needReplace: false,
    });

    const [parts, setParts] = useState<PartItem[]>([{
        partNo: '',
        partName: { vi: '', en: '', cn: '' },
        partType: 'consumable',
        reason: null,
        qty: '01',
        lastMaintenance: '',
        needReplace: true,
        note: '',
        file: null,
        previewUrl: '',
        searchQuery: '',
        searchItemsPart: [],
        searchLoading: false,
    }]);

    const [departments, setDepartments] = useState<string[]>([]);
    const [areasByDept, setAreasByDept] = useState<Record<string, string[]>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [snackbar, setSnackbar] = useState({ show: false, msg: '', severity: 'info' as 'info' | 'success' | 'warning' | 'error' });
    const [deletedParts, setDeletedParts] = useState<(string | number)[]>([]);

    // STT State
    const [isRecording, setIsRecording] = useState(false);
    const [currentSink, setCurrentSink] = useState<{ type: 'main' | 'part' | null, index: number | null }>({ type: null, index: null });
    const [recognition, setRecognition] = useState<any>(null);

    const searchTimer = useRef<any>(null);
    const partSearchTimer = useRef<any>(null);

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

    useEffect(() => {
        getDeptAndAreaList();
        initSTT();
        hydrateFromLocalStorage();
    }, []);

    const hydrateFromLocalStorage = () => {
        try {
            const stored = localStorage.getItem('ems:selectedAsset');
            if (stored) {
                const item = JSON.parse(stored);
                // If it's a review/edit from table
                if (item.asset_code) {
                    setForm(prev => ({
                        ...prev,
                        assetCode: item.asset_code,
                        assetNumber: item.asset_number || item.item_no || '',
                        assetName: item.asset_name || { vi: item.name_s, en: item.name_e, cn: item.name_t },
                        storageDept: item.storage_dept || item.belong_dept || '',
                        storageArea: item.storage_area || item.area_code || '',
                        cancel: item.cancel || null,
                    }));

                    setShowForm(true);

                    // If we have detailed repair data (from review)
                    if (item.id) {
                        getDataRepairByCode(item.asset_code);
                    } else if (Array.isArray(item._rows)) {
                        // For grouped deleted data
                        applyRepairResponse(item._rows);
                    }
                }
            }
        } catch (e) {
            console.error('hydrateFromLocalStorage error', e);
        }
    };

    const getDataRepairByCode = async (code: string) => {
        try {
            const res: any = await backend.get(`/ems/getDataRepairByCode/${code}`);
            if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
                applyRepairResponse(res.data);
            }
        } catch (e) {
            console.error('getDataRepairByCode error:', e);
        }
    };

    const applyRepairResponse = (rows: any[]) => {
        const head = rows[0];
        setForm(prev => ({
            ...prev,
            assetCode: head.asset_code || prev.assetCode,
            assetNumber: head.asset_number || prev.assetNumber,
            assetName: safeParse(head.asset_name) || prev.assetName,
            storageDept: head.storage_dept || prev.storageDept,
            storageArea: head.storage_area || prev.storageArea,
            fixingType: head.fixing_type === 'replace_parts' ? 'Replace parts' : 'Normal fixing',
            lastMaintenance: head.fixing_type === 'normal_fixing' ? head.last_maintenance_date || '' : '',
            needReplace: head.fixing_type === 'normal_fixing' ? head.need_replace === 'true' || head.need_replace === true : false,
            note: head.fixing_type === 'normal_fixing' ? head.note || '' : '',
            cancel: head.cancel || null,
        }));

        if (head.fixing_type === 'replace_parts') {
            setParts(rows.map(r => ({
                partNo: r.part_no || '',
                partName: safeParse(r.part_name),
                partType: r.part_type || 'consumable',
                reason: r.reason_replace || null,
                qty: String(r.qty_replace || '01').padStart(2, '0'),
                lastMaintenance: r.last_maintenance_date || '',
                needReplace: r.need_replace === 'true' || r.need_replace === true,
                note: r.note || '',
                file: null,
                previewUrl: '',
                searchQuery: r.part_no || '',
                searchItemsPart: [],
                searchLoading: false,
                id: r.id || r.trans_id || null,
            })));
        }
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

    const onConfirmAsset = async () => {
        if (!selectedAsset && !form.assetCode) {
            notify(t('Please select an Asset Number'), 'warning');
            return;
        }

        // if (form.assetCode) {
        //     await getDataRepairByCode(form.assetCode);
        // }

        setShowForm(true);
    };

    const handleSelectAsset = (asset: Asset | null) => {
        setSelectedAsset(asset);
        if (asset) {
            setForm(prev => ({
                ...prev,
                assetCode: asset.asset_no,
                assetNumber: asset.item_no,
                assetName: { vi: asset.name_s, en: asset.name_e, cn: asset.name_t },
                storageDept: asset.belong_dept || '',
                storageArea: '',
            }));
        }
    };

    const addPart = () => {
        setParts([...parts, {
            partNo: '',
            partName: { vi: '', en: '', cn: '' },
            partType: 'consumable',
            reason: null,
            qty: '01',
            lastMaintenance: '',
            needReplace: true,
            note: '',
            file: null,
            previewUrl: '',
            searchQuery: '',
            searchItemsPart: [],
            searchLoading: false,
        }]);
    };

    const removePart = (idx: number) => {
        const newParts = [...parts];
        const removed = newParts[idx];
        if (removed.id) {
            setDeletedParts(prev => [...prev, removed.id!]);
        }
        newParts.splice(idx, 1);
        setParts(newParts);
    };

    const updatePart = (idx: number, field: keyof PartItem, value: any) => {
        const newParts = [...parts];
        (newParts[idx] as any)[field] = value;
        setParts(newParts);
    };

    const onSearchPart = async (idx: number, val: string) => {
        // Update the query immediately for the input field
        setParts(prevParts => {
            const newParts = [...prevParts];
            newParts[idx] = { ...newParts[idx], searchQuery: val };
            return newParts;
        });

        clearTimeout(partSearchTimer.current);

        // If empty or too short, clear results immediately
        if (val.trim().length < 2) {
            setParts(prevParts => {
                const newParts = [...prevParts];
                newParts[idx] = { ...newParts[idx], searchItemsPart: [], searchLoading: false };
                return newParts;
            });
            return;
        }

        partSearchTimer.current = setTimeout(async () => {
            // Set loading state
            setParts(prevParts => {
                const newParts = [...prevParts];
                newParts[idx] = { ...newParts[idx], searchLoading: true };
                return newParts;
            });

            try {
                const res: any = await backend.get(`/ems/getItemsPartBySearch`, { params: { search: val.trim() } });

                setParts(prevParts => {
                    const newParts = [...prevParts];

                    if (res?.success) {
                        const rawItems = res.data || [];
                        const detailsMap = new Map();
                        if (res.partNoAvailable && Array.isArray(res.partNoAvailable)) {
                            res.partNoAvailable.forEach((d: any) => {
                                if (d.part_no) detailsMap.set(d.part_no, d);
                            });
                        }

                        // Merge details into items
                        const mergedItems = rawItems.map((item: any) => {
                            const detail = detailsMap.get(item.ITEM_NO);
                            return {
                                ...item,
                                _detail: detail || null
                            };
                        });

                        newParts[idx] = { ...newParts[idx], searchItemsPart: mergedItems };
                    } else {
                        newParts[idx] = { ...newParts[idx], searchItemsPart: [] };
                    }
                    newParts[idx] = { ...newParts[idx], searchLoading: false };
                    return newParts;
                });

            } catch (e) {
                console.error('onSearchPart error:', e);
                setParts(prevParts => {
                    const newParts = [...prevParts];
                    newParts[idx] = { ...newParts[idx], searchItemsPart: [], searchLoading: false };
                    return newParts;
                });
            }
        }, 300);
    };

    const handleSelectPart = (idx: number, item: any) => {
        if (!item) return;

        setParts(prevParts => {
            const newParts = [...prevParts];

            // Basic info
            const partNo = item.ITEM_NO || '';
            const partName = { vi: item.NAME_S || '', en: item.NAME_E || '', cn: item.NAME_T || '' };

            // Extra info from merged detail
            const detail = item._detail;

            newParts[idx] = {
                ...newParts[idx],
                partNo,
                partName: detail?.part_name ? safeParse(detail.part_name) : partName,
                partType: detail?.part_type || 'consumable',
                qty: String(detail?.qty_replace || '01').padStart(2, '0'),
                reason: detail?.reason_replace || null,
                lastMaintenance: detail?.last_maintenance_date || '',
                note: detail?.note || '',
                // If the selected item actually has an ID (e.g. from previous save), we might want to keep it or handle it.
                // But usually search results are "new" references unless we explicitly map them.
            };

            return newParts;
        });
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

    const handlePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>, idx: number) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const { blob, dataUrl } = await resizeImage(file);
            updatePart(idx, 'file', blob);
            updatePart(idx, 'previewUrl', dataUrl);
        } catch (err) {
            console.error(err);
            notify(t('Failed to process the image'), 'error');
        }
    };

    // STT logic
    const initSTT = () => {
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SR) return;

        const recognizer = new SR();
        recognizer.lang = locale === 'vi' ? 'vi-VN' : locale === 'cn' ? 'zh-CN' : 'en-US';
        recognizer.interimResults = true;
        recognizer.continuous = false;

        recognizer.onresult = (e: any) => {
            const res = e.results[e.results.length - 1];
            const text = res[0] && res[0].transcript ? res[0].transcript.trim() : '';
            if (!text) return;

            if (res.isFinal) {
                // We'll append in toggleSTT's start block or here
                // Note: Simplified logic for Next.js state
                setForm(prev => {
                    if (currentSink.type === 'main') {
                        const needSpace = prev.note && !prev.note.endsWith(' ') ? ' ' : '';
                        return { ...prev, note: (prev.note || '') + needSpace + text };
                    }
                    return prev;
                });

                if (currentSink.type === 'part' && currentSink.index !== null) {
                    setParts(prev => {
                        const newParts = [...prev];
                        const idx = currentSink.index!;
                        const cur = newParts[idx].note;
                        const needSpace = cur && !cur.endsWith(' ') ? ' ' : '';
                        newParts[idx].note = cur + needSpace + text;
                        return newParts;
                    });
                }
            }
        };

        recognizer.onend = () => {
            if (isRecording) recognizer.start();
        };

        setRecognition(recognizer);
    };

    const toggleSTT = (type: 'main' | 'part', index: number | null = null) => {
        if (!recognition) {
            notify('Speech Recognition not supported', 'warning');
            return;
        }

        if (isRecording && currentSink.type === type && currentSink.index === index) {
            recognition.stop();
            setIsRecording(false);
            setCurrentSink({ type: null, index: null });
        } else {
            if (isRecording) recognition.stop();
            setCurrentSink({ type, index });
            setIsRecording(true);
            recognition.start();
        }
    };

    const onSave = async () => {
        setIsSaving(true);
        try {
            const payload = {
                submitter: activeUser ? `${activeUser.username} - ${activeUser.name}` : '',
                mode: form.fixingType === 'Replace parts' ? 'replace_parts' : 'normal_fixing',
                asset: {
                    assetCode: form.assetCode,
                    assetNumber: form.assetNumber,
                    assetName: form.assetName,
                    storageDept: form.storageDept,
                    storageArea: form.storageArea,
                },
                normalFixing: form.fixingType === 'Normal fixing' ? {
                    lastMaintenance: form.lastMaintenance,
                    needReplace: form.needReplace,
                    note: form.note,
                } : null,
                replaceParts: form.fixingType === 'Replace parts' ? parts.map(p => ({
                    partNo: p.partNo,
                    partName: p.partName,
                    partType: p.partType,
                    reason: p.reason,
                    qty: p.qty,
                    lastMaintenance: p.lastMaintenance,
                    needReplace: p.needReplace,
                    note: p.note,
                    id: p.id || null,
                })) : [],
                deletedParts: deletedParts,
            };

            const res: any = await backend.post('/ems/saveRepairRequest', payload);
            if (res?.success) {
                notify(t('Saved successfully'), 'success');
                router.push('/tbl-repair');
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

    const safeParse = (str: any) => {
        if (typeof str !== 'string') return str;
        try {
            return JSON.parse(str);
        } catch (e) {
            return str;
        }
    };

    const getLocalizedText = (input: any) => {
        if (!input) return '';
        const parsed = safeParse(input);
        if (typeof parsed === 'string') return parsed;
        return parsed[locale] || parsed.en || '';
    };

    return (
        <PageLayout>
            <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f4f7f9', minHeight: '90vh' }}>
                {!showForm ? (
                    <Box sx={{ textAlign: 'center', py: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 1, mr: 8 }}>
                            <IconButton onClick={() => router.push('/select-task')} sx={{ mr: 2 }}>
                                <ArrowLeft strokeWidth={2.5} color="#000" />
                            </IconButton>
                            <Typography variant="h4" fontWeight="bold">{t('Repair')}</Typography>
                        </Box>

                        <Box sx={{ mb: 2, display: 'flex', justifyContent: 'center' }}>
                            <Box sx={{ border: '2px solid #ccc', borderRadius: '12px', p: 3, bgcolor: '#fff', boxShadow: 1 }}>
                                <QrCode size={120} style={{ opacity: 0.3 }} />
                            </Box>
                        </Box>

                        <Button
                            variant="contained"
                            color="warning"
                            sx={{ mb: 4, px: 6, py: 1.5, borderRadius: '25px', fontWeight: 'bold' }}
                            onClick={() => alert('Scanner not implemented')}
                        >
                            {t('Scan QR')}
                        </Button>

                        <Box sx={{ maxWidth: 500, mx: 'auto' }}>
                            <Autocomplete
                                options={searchResults}
                                getOptionLabel={(option) => option.asset_no}
                                loading={searchLoading}
                                inputValue={searchQuery}
                                onInputChange={(_, val) => onSearchEquipment(val)}
                                onChange={(_, val) => handleSelectAsset(val)}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        label={t('Search Asset Number')}
                                        variant="outlined"
                                        fullWidth
                                        sx={{ bgcolor: '#fff', borderRadius: 1 }}
                                        InputProps={{
                                            ...params.InputProps,
                                            endAdornment: (
                                                <React.Fragment>
                                                    {searchLoading ? <CircularProgress color="inherit" size={20} /> : null}
                                                    {searchQuery && (
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => {
                                                                setSearchQuery('');
                                                                setSearchResults([]);
                                                            }}
                                                            sx={{ mr: 0.5 }}
                                                        >
                                                            <X size={16} />
                                                        </IconButton>
                                                    )}
                                                    {params.InputProps.endAdornment}
                                                </React.Fragment>
                                            ),
                                        }}
                                    />
                                )}
                            />
                            <Button
                                variant="contained"
                                fullWidth
                                sx={{ mt: 3, py: 1.5, borderRadius: 1, fontWeight: 'bold' }}
                                onClick={onConfirmAsset}
                            >
                                {t('Confirm')}
                            </Button>
                        </Box>
                    </Box>
                ) : (
                    <Grid container justifyContent="center">
                        <Grid size={{ xs: 12, md: 8 }}>
                            <Card sx={{ p: 0, borderRadius: 2, boxShadow: 3, overflow: 'hidden' }}>
                                {/* Header */}
                                <Box sx={{ p: 2, bgcolor: '#fff', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center' }}>
                                    <Box
                                        sx={{ width: 40, height: 24, bgcolor: '#FF9800', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2, cursor: 'pointer' }}
                                        onClick={() => {
                                            localStorage.removeItem('ems:selectedAsset');
                                            router.back();
                                        }}
                                    >
                                        <ArrowLeft size={16} color="#fff" strokeWidth={3} />
                                    </Box>
                                    <Typography variant="h6" fontWeight="bold" sx={{ color: '#444' }}>{t('Repair Registration')}</Typography>
                                </Box>

                                <Box sx={{ p: 3 }}>
                                    <Grid container spacing={3}>
                                        {/* Asset Info */}
                                        <Grid size={{ xs: 8, md: 8 }}>
                                            <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8F9FA', borderRadius: 2 }}>
                                                <Grid container spacing={1}>
                                                    <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Asset Number')}:</Typography></Grid>
                                                    <Grid size={{ xs: 7 }}><Typography variant="body1" sx={{ fontWeight: 'bold' }}>{form.assetCode || '-'}</Typography></Grid>
                                                    <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Item Number')}:</Typography></Grid>
                                                    <Grid size={{ xs: 7 }}><Typography variant="body1">{form.assetNumber || '-'}</Typography></Grid>
                                                    <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{t('Equipment Name')}:</Typography></Grid>
                                                    <Grid size={{ xs: 7 }}><Typography variant="body1">{getLocalizedText(form.assetName) || '-'}</Typography></Grid>
                                                </Grid>
                                            </Paper>
                                        </Grid>

                                        {/* Storage */}
                                        <Grid size={{ xs: 4, md: 4 }}>
                                            <Autocomplete
                                                options={departments}
                                                value={form.storageDept}
                                                onChange={(_, v) => setForm({ ...form, storageDept: v || '' })}
                                                renderInput={(params) => <TextField {...params} label={t('Storage Department')} size="small" fullWidth />}
                                            />
                                            <Autocomplete
                                                sx={{ mt: 2 }}
                                                options={areasForSelectedDept}
                                                value={form.storageArea}
                                                onChange={(_, v) => setForm({ ...form, storageArea: v || '' })}
                                                renderInput={(params) => <TextField {...params} label={t('Storage Area')} size="small" fullWidth />}
                                            />
                                        </Grid>

                                        <Grid size={{ xs: 12 }}><Divider sx={{ my: 0 }} /></Grid>

                                        {/* Fixing Type */}
                                        <Grid size={{ xs: 12 }}>
                                            <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ color: '#555' }}>{t('Fixing Type')}</Typography>
                                            <ToggleButtonGroup
                                                value={form.fixingType}
                                                exclusive
                                                onChange={(_, v) => v && setForm({ ...form, fixingType: v })}
                                                size="small"
                                                sx={{
                                                    display: 'flex',
                                                    flexWrap: 'wrap',
                                                    gap: 1,
                                                    '& .MuiToggleButtonGroup-grouped': {
                                                        border: '1px solid #ccc !important',
                                                        borderRadius: '4px !important',
                                                        px: 2,
                                                        bgcolor: '#F5F5F5',
                                                        color: '#777',
                                                        '&.Mui-selected': {
                                                            bgcolor: '#1976D2',
                                                            color: '#fff',
                                                            '&:hover': { bgcolor: '#1565C0' }
                                                        }
                                                    }
                                                }}
                                            >
                                                <ToggleButton value="Normal fixing">{t('Normal fixing')}</ToggleButton>
                                                <ToggleButton value="Replace parts">{t('Replace parts')}</ToggleButton>
                                            </ToggleButtonGroup>
                                        </Grid>

                                        {form.fixingType === 'Normal fixing' && (
                                            <>
                                                <Grid size={{ xs: 12, md: 4 }}>
                                                    <TextField
                                                        fullWidth
                                                        type="date"
                                                        label={t('Previous repair date')}
                                                        InputLabelProps={{ shrink: true }}
                                                        value={form.lastMaintenance}
                                                        onChange={(e) => setForm({ ...form, lastMaintenance: e.target.value })}
                                                        size="small"
                                                    />
                                                </Grid>
                                                <Grid size={{ xs: 12, md: 8 }} sx={{ display: 'flex', alignItems: 'center' }}>
                                                    <Typography variant="body2" sx={{ mr: 2, color: '#555', fontWeight: 500 }}>{t('Replace Parts?')}</Typography>
                                                    <ToggleButtonGroup
                                                        value={form.needReplace}
                                                        exclusive
                                                        onChange={(_, v) => v !== null && setForm({ ...form, needReplace: v })}
                                                        size="small"
                                                        sx={{
                                                            gap: 1,
                                                            '& .MuiToggleButtonGroup-grouped': {
                                                                border: '1px solid #ccc !important',
                                                                borderRadius: '4px !important',
                                                                px: 3,
                                                                bgcolor: '#F5F5F5',
                                                                color: '#777',
                                                                '&.Mui-selected': {
                                                                    bgcolor: '#1976D2',
                                                                    color: '#fff',
                                                                    '&:hover': { bgcolor: '#1565C0' }
                                                                }
                                                            }
                                                        }}
                                                    >
                                                        <ToggleButton value={true}>{t('YES')}</ToggleButton>
                                                        <ToggleButton value={false}>{t('NO')}</ToggleButton>
                                                    </ToggleButtonGroup>
                                                </Grid>
                                                <Grid size={{ xs: 12 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                                                        <Typography variant="subtitle2" fontWeight="bold" sx={{ color: '#555' }}>{t('Note')}</Typography>
                                                        <IconButton
                                                            color={isRecording && currentSink.type === 'main' ? 'error' : 'default'}
                                                            onClick={() => toggleSTT('main')}
                                                            sx={{ ml: 1, p: 0.5 }}
                                                        >
                                                            <Mic size={18} />
                                                        </IconButton>
                                                    </Box>
                                                    <TextField
                                                        fullWidth
                                                        multiline
                                                        rows={4}
                                                        placeholder={t('Please describe the repair details')}
                                                        value={form.note}
                                                        onChange={(e) => setForm({ ...form, note: e.target.value })}
                                                        sx={{ bgcolor: '#fff' }}
                                                    />
                                                </Grid>
                                            </>
                                        )}

                                        {form.fixingType === 'Replace parts' && (
                                            <Grid size={{ xs: 12 }}>
                                                {parts.map((p, idx) => (
                                                    <Paper key={idx} variant="outlined" sx={{ p: 2, mb: 3, bgcolor: '#F8F9FA' }}>
                                                        <Grid container spacing={2}>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <Autocomplete
                                                                    freeSolo
                                                                    options={p.searchItemsPart}
                                                                    getOptionLabel={(option) => (typeof option === 'string' ? option : option.ITEM_NO || option.partNo || '')}
                                                                    loading={p.searchLoading}
                                                                    inputValue={p.searchQuery}
                                                                    onInputChange={(_, val) => onSearchPart(idx, val)}
                                                                    onChange={(_, val) => handleSelectPart(idx, val)}
                                                                    renderInput={(params) => (
                                                                        <TextField {...params} label={t('Part No')} size="small" fullWidth />
                                                                    )}
                                                                />
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    label={t('Part Name')}
                                                                    value={getLocalizedText(p.partName)}
                                                                    InputProps={{ readOnly: true }}
                                                                    size="small"
                                                                    sx={{ bgcolor: '#eee' }}
                                                                />
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <Typography variant="caption" fontWeight="bold" sx={{ color: '#666', mb: 0.5, display: 'block' }}>{t('Part Type')}</Typography>
                                                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                                                    {[
                                                                        { label: t('Consumable'), value: 'consumable' },
                                                                        { label: t('Important components'), value: 'replaceable' },
                                                                        { label: t('Both'), value: 'both' }
                                                                    ].map((btn) => (
                                                                        <Button
                                                                            key={btn.value}
                                                                            size="small"
                                                                            variant={p.partType === btn.value ? 'contained' : 'outlined'}
                                                                            onClick={() => updatePart(idx, 'partType', btn.value)}
                                                                            sx={{ textTransform: 'none', borderRadius: '4px' }}
                                                                        >
                                                                            {btn.label}
                                                                        </Button>
                                                                    ))}
                                                                </Box>
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    type="number"
                                                                    label={t('Quantity')}
                                                                    value={p.qty}
                                                                    onChange={(e) => updatePart(idx, 'qty', e.target.value)}
                                                                    size="small"
                                                                />
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                                <Typography variant="body2" fontWeight="bold" sx={{ color: '#666' }}>{t('Reason')}:</Typography>
                                                                <Box sx={{ display: 'flex', gap: 1 }}>
                                                                    <Button size="small" variant={p.reason === 'damage' ? 'contained' : 'outlined'} onClick={() => updatePart(idx, 'reason', 'damage')} sx={{ textTransform: 'none' }}>{t('Damage')}</Button>
                                                                    <Button size="small" variant={p.reason === 'aging' ? 'contained' : 'outlined'} onClick={() => updatePart(idx, 'reason', 'aging')} sx={{ textTransform: 'none' }}>{t('Aging')}</Button>
                                                                </Box>
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <TextField
                                                                    fullWidth
                                                                    type="date"
                                                                    label={t('Previous repair date')}
                                                                    InputLabelProps={{ shrink: true }}
                                                                    value={p.lastMaintenance}
                                                                    onChange={(e) => updatePart(idx, 'lastMaintenance', e.target.value)}
                                                                    size="small"
                                                                />
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <Box sx={{ p: 2, border: '1px dashed #ccc', borderRadius: 2, textAlign: 'center', bgcolor: '#fff' }}>
                                                                    {p.previewUrl ? (
                                                                        <Box sx={{ position: 'relative', display: 'inline-block' }}>
                                                                            <img src={p.previewUrl} style={{ maxHeight: 120, borderRadius: 4 }} />
                                                                            <IconButton
                                                                                size="small"
                                                                                sx={{ position: 'absolute', top: -10, right: -10, bgcolor: 'error.main', color: 'white', '&:hover': { bgcolor: 'error.dark' } }}
                                                                                onClick={() => { updatePart(idx, 'file', null); updatePart(idx, 'previewUrl', ''); }}
                                                                            >
                                                                                <X size={14} />
                                                                            </IconButton>
                                                                        </Box>
                                                                    ) : (
                                                                        <Box sx={{ color: 'text.secondary', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                                            <Camera size={28} style={{ opacity: 0.5, marginBottom: 8 }} />
                                                                            <Typography variant="caption" sx={{ mb: 2 }}>{t('Upload or Take Photo')}</Typography>
                                                                            <Box sx={{ display: 'flex', gap: 1 }}>
                                                                                <Button size="small" variant="outlined" startIcon={<Upload size={14} />} onClick={() => (document.getElementById(`upload-${idx}`) as any)?.click()} sx={{ fontSize: '0.75rem' }}>{t('Upload')}</Button>
                                                                                <Button size="small" variant="outlined" startIcon={<Camera size={14} />} onClick={() => (document.getElementById(`camera-${idx}`) as any)?.click()} sx={{ fontSize: '0.75rem' }}>{t('Take Photo')}</Button>
                                                                            </Box>
                                                                        </Box>
                                                                    )}
                                                                    <input id={`upload-${idx}`} type="file" hidden accept="image/*" onChange={(e) => handlePhotoCapture(e, idx)} />
                                                                    <input id={`camera-${idx}`} type="file" hidden accept="image/*" capture="environment" onChange={(e) => handlePhotoCapture(e, idx)} />
                                                                </Box>
                                                            </Grid>
                                                            <Grid size={{ xs: 12, md: 6 }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                                                                    <Typography variant="caption" fontWeight="bold" sx={{ color: '#666' }}>{t('Note')}</Typography>
                                                                    <IconButton
                                                                        size="small"
                                                                        color={isRecording && currentSink.type === 'part' && currentSink.index === idx ? 'error' : 'default'}
                                                                        onClick={() => toggleSTT('part', idx)}
                                                                        sx={{ ml: 0.5, p: 0.3 }}
                                                                    >
                                                                        <Mic size={14} />
                                                                    </IconButton>
                                                                </Box>
                                                                <TextField
                                                                    fullWidth
                                                                    multiline
                                                                    rows={4}
                                                                    value={p.note}
                                                                    onChange={(e) => updatePart(idx, 'note', e.target.value)}
                                                                    size="small"
                                                                    sx={{ bgcolor: '#fff' }}
                                                                />
                                                                {parts.length > 1 && (
                                                                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                                                                        <Button
                                                                            size="small"
                                                                            color="error"
                                                                            variant="outlined"
                                                                            startIcon={<Trash2 size={16} />}
                                                                            onClick={() => removePart(idx)}
                                                                            sx={{ textTransform: 'none' }}
                                                                        >
                                                                            {t('Remove item')}
                                                                        </Button>
                                                                    </Box>
                                                                )}
                                                            </Grid>
                                                        </Grid>
                                                    </Paper>
                                                ))}
                                                <Button startIcon={<PlusCircle size={18} />} onClick={addPart} variant="outlined" sx={{ textTransform: 'none', borderStyle: 'dashed' }}>{t('Add another part item')}</Button>
                                            </Grid>
                                        )}

                                        {/* Footer Actions */}
                                        <Grid size={{ xs: 12 }} sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                                            <Button
                                                variant="contained"
                                                sx={{ bgcolor: '#FF9800', '&:hover': { bgcolor: '#F57C00' }, px: 4, textTransform: 'none' }}
                                                onClick={() => {
                                                    localStorage.removeItem('ems:selectedAsset');
                                                    router.back();
                                                }}
                                            >
                                                {t('Back')}
                                            </Button>
                                            <Button
                                                variant="contained"
                                                sx={{ bgcolor: '#1976D2', px: 6, textTransform: 'none' }}
                                                onClick={onSave}
                                                disabled={isSaving}
                                            >
                                                {isSaving ? <CircularProgress size={24} color="inherit" /> : t('Save')}
                                            </Button>
                                        </Grid>
                                    </Grid>
                                </Box>
                            </Card>
                        </Grid>
                    </Grid>
                )}
            </Box>

            <Snackbar
                open={snackbar.show}
                autoHideDuration={4000}
                onClose={() => setSnackbar({ ...snackbar, show: false })}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            >
                <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, show: false })} variant="filled">
                    {snackbar.msg}
                </Alert>
            </Snackbar>
        </PageLayout>
    );
}
