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
        cancel: null as any,
    });

    const [maintenanceTypeTemplates, setMaintenanceTypeTemplates] = useState<any[]>([]);
    const [selectedMaintenanceType, setSelectedMaintenanceType] = useState('');
    const [statusAuto, setStatusAuto] = useState({
        active: false,
        prev: 'in-use',
        level: null as 'maintenance' | 'repair' | null,
    });
    const [lastMaintenanceFromLS, setLastMaintenanceFromLS] = useState(false);
    const [hydratedFromLS, setHydratedFromLS] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const cameraInputRef = useRef<HTMLInputElement>(null);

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

    const areasForSelectedDept = useMemo(() => {
        return areasByDept[form.storageDept] || [];
    }, [form.storageDept, areasByDept]);

    const normalizeAnyTasks = (list: any[]): MaintenanceTask[] => {
        if (!Array.isArray(list)) return [];
        return list.map((row) => {
            // Case A: { task_vi, task_cn, task_en, type }
            if (row && (row.task_en !== undefined || row.task_vi !== undefined || row.task_cn !== undefined)) {
                return {
                    vi: row.task_vi || '',
                    cn: row.task_cn || '',
                    en: row.task_en || '',
                    state: row.type ?? null,
                };
            }
            // Case B: { task, type }
            if (row && typeof row === 'object' && 'task' in row) {
                return { vi: '', cn: '', en: row.task || '', state: row.type ?? null };
            }
            // Case C: { "Label": "..." }
            if (row && typeof row === 'object' && Object.keys(row).length === 1) {
                const label = Object.keys(row)[0];
                return { vi: '', cn: '', en: label || '', state: row[label] ?? null };
            }
            return { vi: '', cn: '', en: String(row || ''), state: null };
        });
    };

    const hasAnyRepair = (sec: MaintenanceTask[], ter: MaintenanceTask[]) => {
        return sec.some(t => t.state === 'repair') || ter.some(t => t.state === 'repair');
    };

    const hasAnyMaintenance = (sec: MaintenanceTask[], ter: MaintenanceTask[]) => {
        return sec.some(t => t.state === 'maintenance') || ter.some(t => t.state === 'maintenance');
    };

    const updateStatusByTasks = (sec: MaintenanceTask[], ter: MaintenanceTask[], currentStatus: string) => {
        const anyRepair = hasAnyRepair(sec, ter);
        const anyMaintenance = hasAnyMaintenance(sec, ter);

        // Check if ALL items in list are maintenance (and list is not empty)
        // const all = [...sec, ...ter];
        // const allMaintenance = all.length > 0 && all.every(t => t.state === 'maintenance');

        // Update per user request: either 2nd OR 3rd level full maintenance is enough
        const allSecMaintenance = sec.length > 0 && sec.every(t => t.state === 'maintenance');
        const allTerMaintenance = ter.length > 0 && ter.every(t => t.state === 'maintenance');
        const validMaintenanceCompletion = allSecMaintenance || allTerMaintenance;

        if (anyRepair) {
            if (!statusAuto.active) {
                setStatusAuto(prev => ({ ...prev, prev: currentStatus || 'in-use', active: true, level: 'repair' }));
            } else {
                setStatusAuto(prev => ({ ...prev, level: 'repair' }));
            }
            if (currentStatus !== 'repaired') {
                setForm(f => ({ ...f, status: 'repaired' }));
            }
            return;
        }

        if (validMaintenanceCompletion) {
            if (currentStatus !== 'in-use') {
                setForm(f => ({ ...f, status: 'in-use' }));
            }
            if (statusAuto.active) {
                setStatusAuto({ active: false, prev: 'in-use', level: null });
            }
            return;
        }

        if (anyMaintenance) {
            if (!statusAuto.active) {
                setStatusAuto(prev => ({ ...prev, prev: currentStatus || 'in-use', active: true, level: 'maintenance' }));
            } else {
                setStatusAuto(prev => ({ ...prev, level: 'maintenance' }));
            }
            if (currentStatus !== 'under_maintenance') {
                setForm(f => ({ ...f, status: 'under_maintenance' }));
            }
            return;
        }

        if (statusAuto.active) {
            setForm(f => ({ ...f, status: statusAuto.prev || 'in-use' }));
            setStatusAuto({ active: false, prev: 'in-use', level: null });
        }
    };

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
                const templates = res.data.map((item: any) => ({
                    id: item.id,
                    maintenance_type: item.maintenance_type,
                    second_level: safeParse(item['2nd_level_maintenance']),
                    third_level: safeParse(item['3rd_level_maintenance']),
                }));
                setMaintenanceTypeTemplates(templates);

                // Don't overwrite if hydrated from LS or already have tasks
                if (!hydratedFromLS && !secondaryTasks.length && !tertiaryTasks.length && selectedMaintenanceType) {
                    buildTasksFromTemplate(selectedMaintenanceType, templates);
                }
            }
        } catch (err) {
            console.error('getMaintenanceType error:', err);
        }
    };

    const safeParse = (jsonStr: string) => {
        try {
            if (!jsonStr) return [];
            return JSON.parse(jsonStr);
        } catch (e) {
            console.warn('safeParse error:', e);
            return [];
        }
    };

    const buildTasksFromTemplate = (type: string, templates: any[]) => {
        if (!type || !templates.length) {
            setSecondaryTasks([]);
            setTertiaryTasks([]);
            return;
        }

        const spec = templates.find((t: any) => t.maintenance_type === type);
        if (!spec) {
            setSecondaryTasks([]);
            setTertiaryTasks([]);
            return;
        }

        const mapItem = (i: any) => ({
            vi: i?.vi || '',
            cn: i?.cn || '',
            en: i?.en || '',
            state: null as 'maintenance' | 'repair' | null,
        });

        const sec = Array.isArray(spec.second_level) ? spec.second_level.map(mapItem) : [];
        const ter = Array.isArray(spec.third_level) ? spec.third_level.map(mapItem) : [];

        setSecondaryTasks(sec);
        setTertiaryTasks(ter);
        updateStatusByTasks(sec, ter, form.status);
    };

    const fetchMaintenanceData = async (assetCode: string) => {
        try {
            const res: any = await backend.get(`/ems/getMaintenanceByCode/${assetCode}`);
            if (res?.success && res.data) {
                const item = res.data;

                setForm(prev => ({
                    ...prev,
                    assetCode: item.asset_code || '',
                    assetNumber: item.asset_number || '',
                    assetName: item.asset_name || '',
                    storageDept: item.storage_dept || '',
                    storageArea: item.storage_area || '',
                    status: item.status || 'in-use',
                    lastMaintenance: item.last_maintenance_date || '',
                }));

                if (item.last_maintenance_date) {
                    setLastMaintenanceFromLS(true);
                }

                if (item.maintenance_type) {
                    setSelectedMaintenanceType(item.maintenance_type);
                }

                const sec = normalizeAnyTasks(Array.isArray(item['2nd_maintenance']) ? item['2nd_maintenance'] : []);
                const ter = normalizeAnyTasks(Array.isArray(item['3rd_maintenance']) ? item['3rd_maintenance'] : []);

                setSecondaryTasks(sec);
                setTertiaryTasks(ter);
            }
        } catch (err) {
            console.error('fetchMaintenanceData error:', err);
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

    };



    const hydrateFromLocalStorage = () => {
        try {
            const raw = localStorage.getItem('ems:selectedAsset');
            if (!raw) return;
            const item = JSON.parse(raw);

            setForm(prev => ({
                ...prev,
                assetCode: item.asset_code || '',
                assetNumber: item.asset_number || '',
                assetName: item.asset_name || { vi: item.name_s, en: item.name_e, cn: item.name_t },
                storageDept: item.storage_dept || item.belong_dept || '',
                storageArea: item.storage_area || item.area_code || '',
                status: item.status || 'in-use',
                cancel: item.cancel || null,
            }));

            if (item.last_maintenance_date) {
                setForm(prev => ({ ...prev, lastMaintenance: item.last_maintenance_date }));
                setLastMaintenanceFromLS(true);
            } else {
                setForm(prev => ({ ...prev, lastMaintenance: '' }));
                setLastMaintenanceFromLS(false);
            }

            const sec = normalizeAnyTasks(Array.isArray(item['2nd_maintenance']) ? item['2nd_maintenance'] : []);
            const ter = normalizeAnyTasks(Array.isArray(item['3rd_maintenance']) ? item['3rd_maintenance'] : []);

            setSecondaryTasks(sec);
            setTertiaryTasks(ter);

            if (item.maintenance_type) {
                setSelectedMaintenanceType(item.maintenance_type);
            }

            setHydratedFromLS(true);
            setShowForm(true);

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
        if (asset) {
            setForm(prev => ({
                ...prev,
                assetCode: asset.asset_no || '',
                assetNumber: asset.item_no || '',
                assetName: {
                    vi: asset.name_s || '',
                    en: asset.name_e || '',
                    cn: asset.name_t || '',
                },
                storageDept: asset.belong_dept || '',
                storageArea: '',
            }));

            const mType = asset.maintenance_type || '';
            setSelectedMaintenanceType(mType);
            buildTasksFromTemplate(mType, maintenanceTypeTemplates);
        }
    };

    const onConfirmAsset = async () => {
        if (!form.assetCode) {
            notify(t('Please select an Asset Number'), 'warning');
            return;
        }
        setShowForm(true);

        // Ensure selectedMaintenanceType matches current asset
        const asset = searchResults.find(a => a.asset_no === form.assetCode);
        if (asset?.maintenance_type) {
            setSelectedMaintenanceType(asset.maintenance_type);
            buildTasksFromTemplate(asset.maintenance_type, maintenanceTypeTemplates);
        }

        await fetchMaintenanceData(form.assetCode);
    };

    const triggerUpload = () => fileInputRef.current?.click();
    const triggerCamera = () => cameraInputRef.current?.click();
    const clearPhoto = () => {
        setForm(prev => ({ ...prev, photo: null }));
        setPreviewUrl('');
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
            const nextTasks = [...secondaryTasks];
            nextTasks[idx].state = nextTasks[idx].state === state ? null : state;
            setSecondaryTasks(nextTasks);
            updateStatusByTasks(nextTasks, tertiaryTasks, form.status);
        } else {
            const nextTasks = [...tertiaryTasks];
            nextTasks[idx].state = nextTasks[idx].state === state ? null : state;
            setTertiaryTasks(nextTasks);
            updateStatusByTasks(secondaryTasks, nextTasks, form.status);
        }
    };

    const saveCustomTask = (level: 'secondary' | 'tertiary') => {
        const text = newItem[level].trim();
        if (!text) {
            notify(t('Please enter a description'), 'warning');
            return;
        }

        const list = level === 'secondary' ? secondaryTasks : tertiaryTasks;
        const lower = (s: string) => (s || '').toLowerCase();
        const exists = list.some(i =>
            lower(i.vi) === lower(text) ||
            lower(i.en) === lower(text) ||
            lower(i.cn) === lower(text)
        );

        if (exists) {
            notify(t('This item already exists'), 'warning');
            return;
        }

        const task: MaintenanceTask = { vi: text, en: '', cn: '', state: null };
        if (level === 'secondary') setSecondaryTasks([...secondaryTasks, task]);
        else setTertiaryTasks([...tertiaryTasks, task]);

        setNewItem(prev => ({ ...prev, [level]: '' }));
        setAdding(prev => ({ ...prev, [level]: false }));
    };

    const onSave = async () => {
        if (!form.lastMaintenance) {
            notify(t('Missing "previous maintenance date data"!') + '<br>Thiếu dữ liệu "ngày bảo trì trước đó"!<br>缺少 "上次保养日期" 数据!', 'warning');
            return;
        }
        if (!confirm('Are you sure you want to save the maintenance data?')) return;

        setIsSaving(true);
        try {
            const secPayload = secondaryTasks.map(t => ({
                task_vi: t.vi || '',
                task_cn: t.cn || '',
                task_en: t.en || '',
                type: t.state ?? null,
            }));
            const terPayload = tertiaryTasks.map(t => ({
                task_vi: t.vi || '',
                task_cn: t.cn || '',
                task_en: t.en || '',
                type: t.state ?? null,
            }));

            const payload = {
                submitter: activeUser ? `${activeUser.username} - ${activeUser.name}` : '',
                data: form,
                secondaryTasks: secPayload,
                tertiaryTasks: terPayload,
            };

            const res: any = await backend.post('/ems/saveDataMaintenance', payload);
            if (res?.success) {
                notify(t('Saved successfully'), 'success');
                localStorage.removeItem('ems:selectedAsset');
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
        if (input == null) return '';

        let obj = null;
        if (typeof input === 'string') {
            const s = input.trim();
            if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
                try {
                    obj = JSON.parse(s);
                } catch (e) {
                    obj = null;
                }
            }
        } else if (typeof input === 'object') {
            obj = input;
        }

        if (obj && typeof obj === 'object') {
            const currentLocale = locale.toLowerCase();
            const key = currentLocale.startsWith('vi') ? 'vi' :
                currentLocale.startsWith('en') ? 'en' :
                    (currentLocale.startsWith('cn') || currentLocale.startsWith('zh')) ? 'cn' : currentLocale;

            const order = [key, 'en', 'vi', 'cn'];
            for (const k of order) {
                if (obj[k] && String(obj[k]).trim() !== '') return String(obj[k]);
            }

            for (const k of Object.keys(obj)) {
                if (obj[k] && String(obj[k]).trim() !== '') return String(obj[k]);
            }
            return '';
        }

        return String(input);
    };

    const resetToTop = () => {
        localStorage.removeItem('ems:selectedAsset');
        router.back();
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
                            <Typography variant="h4" fontWeight="bold">{t('Maintenance')}</Typography>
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
                                    <Box sx={{ width: 40, height: 24, bgcolor: '#FF9800', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2, cursor: 'pointer' }} onClick={resetToTop}>
                                        <ArrowLeft size={16} color="#fff" strokeWidth={3} />
                                    </Box>
                                    <Typography variant="h6" fontWeight="bold" sx={{ color: '#444' }}>{t('Asset Information')}</Typography>
                                </Box>

                                <Box sx={{ p: 3 }}>
                                    <Grid container spacing={3}>
                                        {/* Left: Info List */}
                                        <Grid size={{ xs: 12, md: 6 }}>
                                            <Paper variant="outlined" sx={{ p: 2, bgcolor: '#F8F9FA', borderRadius: 2 }}>
                                                <Grid container spacing={2}>
                                                    {[
                                                        { label: t('Equipment Name'), value: getLocalizedText(form.assetName) },
                                                        { label: t('Asset Number'), value: form.assetCode },
                                                        { label: t('Item Number'), value: form.assetNumber },
                                                    ].map((item, idx) => (
                                                        <React.Fragment key={idx}>
                                                            <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{item.label}</Typography></Grid>
                                                            <Grid size={{ xs: 7 }}><Typography variant="body2" fontWeight="500">{item.value || '-'}</Typography></Grid>
                                                        </React.Fragment>
                                                    ))}
                                                    <Grid size={{ xs: 12 }}><Divider sx={{ my: 1 }} /></Grid>
                                                    {[
                                                        { label: t('Main Category'), value: form.categoryMain },
                                                        { label: t('Middle Category'), value: form.categoryMiddle },
                                                        { label: t('Sub Category'), value: form.categorySub },
                                                    ].map((item, idx) => (
                                                        <React.Fragment key={idx}>
                                                            <Grid size={{ xs: 5 }}><Typography variant="body2" color="textSecondary">{item.label}</Typography></Grid>
                                                            <Grid size={{ xs: 7 }}><Typography variant="body2">{item.value || '-'}</Typography></Grid>
                                                        </React.Fragment>
                                                    ))}
                                                </Grid>
                                            </Paper>
                                        </Grid>

                                        {/* Right: Photo Upload */}
                                        <Grid size={{ xs: 12, md: 6 }}>
                                            <Box
                                                sx={{
                                                    height: '100%',
                                                    border: '2px dashed #D1D9E0',
                                                    borderRadius: 2,
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    p: 3,
                                                    bgcolor: '#fff',
                                                    position: 'relative'
                                                }}
                                            >
                                                {previewUrl ? (
                                                    <>
                                                        <img src={previewUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }} />
                                                        <IconButton
                                                            onClick={clearPhoto}
                                                            sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(255,255,255,0.8)' }}
                                                        >
                                                            <X size={18} />
                                                        </IconButton>
                                                    </>
                                                ) : (
                                                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                                                        {t('Click a button below to upload or take a photo')}
                                                    </Typography>
                                                )}
                                                <Box sx={{ display: 'flex', gap: 2, mt: previewUrl ? 2 : 0 }}>
                                                    <Button variant="outlined" startIcon={<Upload size={18} />} onClick={triggerUpload} sx={{ bgcolor: '#eee', borderColor: '#ccc', color: '#555' }}>
                                                        {t('Upload')}
                                                    </Button>
                                                    <Button variant="outlined" startIcon={<Camera size={18} />} onClick={triggerCamera} sx={{ bgcolor: '#eee', borderColor: '#ccc', color: '#555' }}>
                                                        {t('Take Photo')}
                                                    </Button>
                                                </Box>
                                                <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handlePhotoCapture} />
                                                <input type="file" hidden ref={cameraInputRef} accept="image/*" capture="environment" onChange={handlePhotoCapture} />
                                            </Box>
                                        </Grid>

                                        {/* Storage */}
                                        <Grid size={{ xs: 6, md: 6 }}>
                                            <Autocomplete
                                                options={departments}
                                                value={form.storageDept}
                                                onChange={(_, v) => setForm({ ...form, storageDept: v || '' })}
                                                renderInput={(params) => <TextField {...params} label={t('Storage Department')} size="small" fullWidth />}
                                            />
                                        </Grid>
                                        <Grid size={{ xs: 6, md: 6 }}>
                                            <Autocomplete
                                                options={areasForSelectedDept}
                                                value={form.storageArea}
                                                onChange={(_, v) => setForm({ ...form, storageArea: v || '' })}
                                                renderInput={(params) => <TextField {...params} label={t('Storage Area')} size="small" fullWidth />}
                                            />
                                        </Grid>

                                        {/* Asset Status */}
                                        <Grid size={{ xs: 12 }}>
                                            <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ color: '#555' }}>{t('Asset Status')}</Typography>
                                            <ToggleButtonGroup
                                                value={form.status}
                                                exclusive
                                                onChange={(_, val) => val && setForm({ ...form, status: val })}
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
                                                <ToggleButton value="idle">{t('Idle (on production line)')}</ToggleButton>
                                                <ToggleButton value="in-use">{t('In Use')}</ToggleButton>
                                                <ToggleButton value="under_maintenance">{t('Under Maintenance')}</ToggleButton>
                                                <ToggleButton value="repaired">{t('Being Repaired')}</ToggleButton>
                                            </ToggleButtonGroup>
                                        </Grid>

                                        {/* Actions */}
                                        <Grid size={{ xs: 12 }}>
                                            <Typography variant="subtitle2" fontWeight="bold" gutterBottom sx={{ color: '#555' }}>{t('Actions')}</Typography>
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
                                                <ToggleButtonGroup
                                                    value={form.actions}
                                                    exclusive
                                                    onChange={(_, val) => setForm({ ...form, actions: val || '' })}
                                                    size="small"
                                                    sx={{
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
                                                    <ToggleButton value="secondary">{t('2nd Maintenance')}</ToggleButton>
                                                    <ToggleButton value="tertiary">{t('3rd Maintenance')}</ToggleButton>
                                                </ToggleButtonGroup>

                                                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Typography variant="body2" color="textSecondary">{t('Previous repair date')}</Typography>
                                                    <TextField
                                                        type="date"
                                                        size="small"
                                                        value={form.lastMaintenance}
                                                        onChange={(e) => setForm({ ...form, lastMaintenance: e.target.value })}
                                                        sx={{ width: 200 }}
                                                    />
                                                </Box>
                                            </Box>
                                        </Grid>

                                        {/* Task Tables */}
                                        {form.actions === 'secondary' && (
                                            <Grid size={{ xs: 12 }}>
                                                <Typography variant="subtitle1" fontWeight="bold" color="primary" sx={{ mb: 1 }}>{t('2nd Maintenance Items')}</Typography>
                                                <TableContainer component={Paper} variant="outlined">
                                                    <Table size="small">
                                                        <TableHead sx={{ bgcolor: '#eee' }}>
                                                            <TableRow>
                                                                <TableCell>{t('Item Description')}</TableCell>
                                                                <TableCell align="center" sx={{ padding: 0, fontSize: '8px' }}>{t('Maintenance')}</TableCell>
                                                                <TableCell align="center" sx={{ padding: 0, fontSize: '8px' }}>{t('Repair / Replace')}</TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {secondaryTasks.map((task, idx) => (
                                                                <TableRow key={idx}>
                                                                    <TableCell>
                                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                                            <Typography variant="body2" sx={{ fontWeight: 500, minWidth: '1.5em' }}>{idx + 1}.</Typography>
                                                                            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>{task.vi}</Typography>
                                                                                <Typography variant="body2">{task.cn}</Typography>
                                                                                <Typography variant="body2" color="textSecondary" sx={{ fontSize: '0.9rem' }}>{task.en}</Typography>
                                                                            </Box>
                                                                        </Box>
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                                                            <Button size="small" variant={task.state === 'maintenance' ? 'contained' : 'outlined'} color="success" onClick={() => setTaskStatus('secondary', idx, 'maintenance')} sx={{ minWidth: 40, p: 0.5 }}><Check size={18} strokeWidth={2.8} /></Button>
                                                                        </Box>
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                                                            <Button size="small" variant={task.state === 'repair' ? 'contained' : 'outlined'} color="error" onClick={() => setTaskStatus('secondary', idx, 'repair')} sx={{ minWidth: 40, p: 0.5 }}><Wrench size={18} strokeWidth={2.8} /></Button>
                                                                        </Box>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                            <TableRow>
                                                                <TableCell colSpan={2}>
                                                                    {adding.secondary ? (
                                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                                            <TextField size="small" fullWidth value={newItem.secondary} onChange={(e) => setNewItem({ ...newItem, secondary: e.target.value })} autoFocus />
                                                                            <Button variant="contained" onClick={() => saveCustomTask('secondary')}>{t('Confirm')}</Button>
                                                                            <Button onClick={() => setAdding({ ...adding, secondary: false })}>{t('Cancel')}</Button>
                                                                        </Box>
                                                                    ) : (
                                                                        <Button startIcon={<PlusCircle size={18} />} onClick={() => setAdding({ ...adding, secondary: true })}>{t('Add task')}</Button>
                                                                    )}
                                                                </TableCell>
                                                            </TableRow>
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            </Grid>
                                        )}

                                        {form.actions === 'tertiary' && (
                                            <Grid size={{ xs: 12 }}>
                                                <Typography variant="subtitle1" fontWeight="bold" color="primary" sx={{ mb: 1 }}>{t('3rd Maintenance Items')}</Typography>
                                                <TableContainer component={Paper} variant="outlined">
                                                    <Table size="small">
                                                        <TableHead sx={{ bgcolor: '#eee' }}>
                                                            <TableRow>
                                                                <TableCell>{t('Item Description')}</TableCell>
                                                                <TableCell align="center" sx={{ padding: 0, fontSize: '8px' }}>{t('Maintenance')}</TableCell>
                                                                <TableCell align="center" sx={{ padding: 0, fontSize: '8px' }}>{t('Repair / Replace')}</TableCell>
                                                            </TableRow>
                                                        </TableHead>
                                                        <TableBody>
                                                            {tertiaryTasks.map((task, idx) => (
                                                                <TableRow key={idx}>
                                                                    <TableCell>
                                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                                            <Typography variant="body2" sx={{ fontWeight: 500, minWidth: '1.5em' }}>{idx + 1}.</Typography>
                                                                            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                                                                                <Typography variant="body2" sx={{ fontWeight: 500 }}>{task.vi}</Typography>
                                                                                <Typography variant="body2">{task.cn}</Typography>
                                                                                <Typography variant="body2" color="textSecondary" sx={{ fontSize: '0.9rem' }}>{task.en}</Typography>
                                                                            </Box>
                                                                        </Box>
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                                                            <Button size="small" variant={task.state === 'maintenance' ? 'contained' : 'outlined'} color="success" onClick={() => setTaskStatus('tertiary', idx, 'maintenance')} sx={{ minWidth: 40, p: 0.5 }}><Check size={18} strokeWidth={2.8} /></Button>
                                                                        </Box>
                                                                    </TableCell>
                                                                    <TableCell align="center">
                                                                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                                                            <Button size="small" variant={task.state === 'repair' ? 'contained' : 'outlined'} color="error" onClick={() => setTaskStatus('tertiary', idx, 'repair')} sx={{ minWidth: 40, p: 0.5 }}><Wrench size={18} strokeWidth={2.8} /></Button>
                                                                        </Box>
                                                                    </TableCell>
                                                                </TableRow>
                                                            ))}
                                                            <TableRow>
                                                                <TableCell colSpan={3}>
                                                                    {adding.tertiary ? (
                                                                        <Box sx={{ display: 'flex', gap: 1 }}>
                                                                            <TextField size="small" fullWidth value={newItem.tertiary} onChange={(e) => setNewItem({ ...newItem, tertiary: e.target.value })} autoFocus />
                                                                            <Button variant="contained" onClick={() => saveCustomTask('tertiary')}>{t('Confirm')}</Button>
                                                                            <Button onClick={() => setAdding({ ...adding, tertiary: false })}>{t('Cancel')}</Button>
                                                                        </Box>
                                                                    ) : (
                                                                        <Button startIcon={<PlusCircle size={18} />} onClick={() => setAdding({ ...adding, tertiary: true })}>{t('Add task')}</Button>
                                                                    )}
                                                                </TableCell>
                                                            </TableRow>
                                                        </TableBody>
                                                    </Table>
                                                </TableContainer>
                                            </Grid>
                                        )}

                                        {/* Footer */}
                                        <Grid size={{ xs: 12 }} sx={{ display: 'flex', justifyContent: 'space-between', mt: 0 }}>
                                            <Button
                                                variant="contained"
                                                sx={{ bgcolor: '#FF9800', '&:hover': { bgcolor: '#F57C00' }, px: 4 }}
                                                onClick={resetToTop}
                                            >
                                                {t('Back')}
                                            </Button>
                                            <Button
                                                variant="contained"
                                                sx={{ bgcolor: '#1976D2', px: 4 }}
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
                    <div dangerouslySetInnerHTML={{ __html: snackbar.msg }} />
                </Alert>
            </Snackbar>
        </PageLayout>
    );
}
