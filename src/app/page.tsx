'use client';

export const dynamic = 'force-static';


import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Tabs,
  Tab,
  TextField,
  Button,
  Typography,
  RadioGroup,
  FormControlLabel,
  Radio,
  Divider,
  CircularProgress,
  Grid,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { Camera, StopCircle, LogIn } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/navigation';
import backend from '@/lib/axios';

export default function LoginPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const [tab, setTab] = useState(0);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
  };

  const setLocale = (newLocale: string) => {
    window.dispatchEvent(new CustomEvent('switch-locale', { detail: newLocale }));
  };

  const getRedirectPath = (user: any) => {
    try {
      const roles = JSON.parse(user.app_roles || '[]');
      const emsRole = roles.find((r: any) => r.app === 'vg-ems');
      return emsRole?.role === 'admin' ? '/overview' : '/select-task';
    } catch (e) {
      return '/select-task';
    }
  };

  const toggleCamera = async () => {
    if (isCapturing) {
      stopCamera();
    } else {
      await startCamera();
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
      setIsCapturing(true);
      intervalRef.current = setInterval(() => {
        captureAndSend();
      }, 2000);
    } catch (error) {
      console.error('Camera Error:', error);
      // Replace with a real notification system later
      alert('Unable to access camera');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsCapturing(false);
  };

  const captureAndSend = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const formData = new FormData();
      formData.append('image_file', blob, 'capture.jpg');

      try {
        const res: any = await backend.post('/ems/recognizeEmployee', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (res.ret_code === 0) {
          stopCamera();
          localStorage.setItem('ems_session', JSON.stringify(res.user));
          console.log('ems_session (facial):', res.user);
          router.push(getRedirectPath(res.user));
        } else if (res.ret_code === -5) {
          // Face not recognized, continue
        } else {
          alert('Recognition Failed: ' + res.msg);
          stopCamera();
        }
      } catch (error: any) {
        console.error('API Error:', error);
      }
    }, 'image/jpeg');
  };

  const handleLogin = async () => {
    if (!username || !password) return;

    setIsLoading(true);
    try {
      const res: any = await backend.post('/global-user/login', {
        username,
        password,
        app: 'ems',
      });
      setIsLoading(false);

      if (res === 'wrong') {
        alert(t('wrong_username_or_password'));
      } else if (res === 'disable') {
        alert(t('account_disabled'));
      } else {
        localStorage.setItem('ems_session', JSON.stringify(res));
        console.log('ems_session (manual):', res);
        router.push(getRedirectPath(res));
      }
    } catch (error: any) {
      setIsLoading(false);
      console.error('Login Error:', error);
    }
  };

  useEffect(() => {
    const sessionStr = localStorage.getItem('ems_session');
    if (sessionStr) {
      const session = JSON.parse(sessionStr);
      router.push(getRedirectPath(session));
    }
    return () => stopCamera();
  }, [router]);

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#f5f5f5'
      }}
    >
      <Card sx={{ maxWidth: 400, width: '100%', elevation: 8 }}>
        <Box sx={{ bgcolor: 'primary.main', color: 'white', p: 2 }}>
          <Typography variant="h6" align="center">
            {t('login')}
          </Typography>
        </Box>

        <Tabs value={tab} onChange={handleTabChange} variant="fullWidth">
          <Tab label="Facial Login" />
          <Tab label="Manual Login" />
        </Tabs>

        <CardContent>
          {tab === 0 ? (
            <Box sx={{ textAlign: 'center' }}>
              <video
                ref={videoRef}
                autoPlay
                muted
                style={{
                  width: '100%',
                  height: 200,
                  backgroundColor: '#b3b3b3',
                  marginBottom: 16,
                  objectFit: 'cover'
                }}
              />
              <Button
                variant="contained"
                startIcon={isCapturing ? <StopCircle /> : <Camera />}
                onClick={toggleCamera}
                sx={{ mb: 2 }}
              >
                {isCapturing ? 'Stop Camera' : 'Start Camera'}
              </Button>
              {isCapturing && (
                <Typography variant="caption" display="block">
                  Auto-capturing every 2 seconds...
                </Typography>
              )}
            </Box>
          ) : (
            <Box component="form" noValidate sx={{ mt: 1 }}>
              <TextField
                margin="normal"
                required
                fullWidth
                label={t('username')}
                autoFocus
                size="small"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                label={t('password')}
                type="password"
                size="small"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              />

              <Divider sx={{ my: 2 }} />

              <ToggleButtonGroup
                value={locale}
                exclusive
                onChange={(_, val) => {
                  if (val) setLocale(val); // 🔑 giống Radio (không cho null)
                }}
                size="small"
                sx={{
                  justifyContent: 'center',
                  gap: 1,
                  '& .MuiToggleButton-root': {
                    px: 2,
                    py: 0.5,
                    fontSize: '12px',
                    textTransform: 'capitalize',
                    border: '1px solid #ccc',
                    borderRadius: '4px',
                    color: '#555',
                    '&.Mui-selected': {
                      bgcolor: 'primary.main',
                      color: '#fff',
                      '&:hover': {
                        bgcolor: 'primary.dark',
                      },
                    },
                  },
                }}
              >
                <ToggleButton value="vi">VI</ToggleButton>
                <ToggleButton value="en">EN</ToggleButton>
                <ToggleButton value="cn">CN</ToggleButton>
              </ToggleButtonGroup>

              <Divider sx={{ mt: 2 }} />

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                <Button
                  variant="contained"
                  onClick={handleLogin}
                  disabled={isLoading}
                  startIcon={isLoading ? <CircularProgress size={20} /> : <LogIn />}
                >
                  {t('login')}
                </Button>
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
