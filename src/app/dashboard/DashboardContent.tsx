'use client';

import React, { useRef } from 'react';
import {
    Box,
    Container,
    Grid,
    Typography,
    Card,
    CardContent,
    CardActionArea
} from '@mui/material';
import { FileSignature, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/navigation';
import backend from '@/lib/axios';

export default function DashboardContent() {
    const t = useTranslations();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const triggerUpload = () => {
        fileInputRef.current?.click();
    };

    const uploadFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!/\.(xls|xlsx)$/i.test(file.name)) {
            alert('Vui lòng chọn file Excel (.xls hoặc .xlsx)');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res: any = await backend.post('/ems/uploadExcelMaintenanceType', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            if (res.success) {
                alert('Tải file thành công!');
            } else {
                alert('Tải file thất bại.');
            }
        } catch (err) {
            console.error('Upload error:', err);
            alert('Có lỗi khi tải file lên.');
        } finally {
            if (event.target) {
                event.target.value = '';
            }
        }
    };

    return (
        <Container maxWidth="lg" sx={{ minHeight: '85vh', position: 'relative', py: 10 }}>
            {/* Background decoration */}
            <Box
                sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: -1,
                    pointerEvents: 'none',
                    background: `
            radial-gradient(1200px 600px at 20% -10%, rgba(99, 102, 241, .15), transparent),
            radial-gradient(1000px 600px at 120% 120%, rgba(34, 197, 94, .15), transparent)
          `
                }}
            />

            <Grid container spacing={4} justifyContent="center" alignItems="start">
                <Grid size={12} sx={{ textAlign: 'center' }}>
                    <Typography variant="h3" component="h1" fontWeight={900} gutterBottom>
                        {t('Please select your task')}
                    </Typography>
                </Grid>

                <Grid size={{ xs: 12, sm: 8, md: 6 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>

                        <Card sx={{
                            borderRadius: '20px',
                            backdropFilter: 'blur(10px)',
                            bgcolor: 'rgba(255, 255, 255, 0.7)',
                            border: '1px solid rgba(0, 0, 0, 0.1)',
                            transition: 'all 0.2s ease-in-out',
                            '&:hover': {
                                transform: 'translateY(-2px)',
                                boxShadow: 8
                            }
                        }}>
                            <CardActionArea component={Link} href="/maintenance">
                                <CardContent sx={{ display: 'flex', alignItems: 'center', minHeight: 140, p: 4 }}>
                                    <FileSignature size={42} color="#3f51b5" style={{ marginRight: 24 }} />
                                    <Box>
                                        <Typography variant="h5" fontWeight={800}>
                                            {t('Maintenance')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ opacity: 0.7 }}>
                                            {t('Schedule & record maintenance')}
                                        </Typography>
                                    </Box>
                                </CardContent>
                            </CardActionArea>
                        </Card>

                        <Card sx={{
                            borderRadius: '20px',
                            backdropFilter: 'blur(10px)',
                            bgcolor: 'rgba(255, 255, 255, 0.7)',
                            border: '1px solid rgba(0, 0, 0, 0.1)',
                            transition: 'all 0.2s ease-in-out',
                            '&:hover': {
                                transform: 'translateY(-2px)',
                                boxShadow: 8
                            }
                        }}>
                            <CardActionArea component={Link} href="/repair">
                                <CardContent sx={{ display: 'flex', alignItems: 'center', minHeight: 140, p: 4 }}>
                                    <Wrench size={42} color="#4caf50" style={{ marginRight: 24 }} />
                                    <Box>
                                        <Typography variant="h5" fontWeight={800}>
                                            {t('Repair')}
                                        </Typography>
                                        <Typography variant="body2" sx={{ opacity: 0.7 }}>
                                            {t('Register repair & replace parts')}
                                        </Typography>
                                    </Box>
                                </CardContent>
                            </CardActionArea>
                        </Card>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            style={{ display: 'none' }}
                            onChange={uploadFile}
                        />
                    </Box>
                </Grid>
            </Grid>
        </Container>
    );
}
