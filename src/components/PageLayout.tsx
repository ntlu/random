'use client';
import React, { useState, useEffect } from 'react';
import {
    Box,
    Drawer,
    AppBar,
    Toolbar,
    List,
    Typography,
    Divider,
    IconButton,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Select,
    MenuItem,
    FormControl,
    Chip
} from '@mui/material';
import {
    Menu as MenuIcon,
    LayoutDashboard,
    ScanSearch,
    View,
    FileSignature,
    Wrench,
    Trash2,
    LogOut,
    Globe
} from 'lucide-react';
import { useTheme, useMediaQuery, ToggleButtonGroup, ToggleButton } from '@mui/material';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname, Link } from '@/navigation';
import { useAuth } from '@/hooks/useAuth';


const drawerWidth = 240;

export default function PageLayout({ children }: { children: React.ReactNode }) {
    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
    const t = useTranslations();
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [drawerOpen, setDrawerOpen] = useState(false);
    const { user: activeUser, isLoading, logout } = useAuth();

    const handleDrawerToggle = () => {
        setDrawerOpen(!drawerOpen);
    };

    const handleLanguageChange = (event: any) => {
        window.dispatchEvent(new CustomEvent('switch-locale', { detail: event.target.value }));
    };

    const menuItems = [
        { title: 'Select Task', to: '/select-task', icon: <ScanSearch /> },
        { title: 'Dashboard', to: '/overview', icon: <View />, roles: ['admin'] },
        { title: 'Maintenance Data', to: '/tbl-maintenance', icon: <FileSignature /> },
        { title: 'Repair Data', to: '/tbl-repair', icon: <Wrench /> },
        { title: 'Deleted Data', to: '/tbl-deleted-data', icon: <Trash2 />, roles: ['admin'] },
    ];

    const filteredItems = menuItems.filter(item => {
        if (!item.roles) return true;
        return activeUser?.role && item.roles.includes(activeUser.role);
    });

    if (isLoading) {
        return null; // Or a loading spinner
    }

    return (
        <Box sx={{ display: 'flex' }}>
            <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
                <Toolbar variant="dense">
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        edge="start"
                        onClick={handleDrawerToggle}
                        sx={{ mr: 2 }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="h6" noWrap component="div">
                            EMS
                        </Typography>
                        <Chip
                            label="V.1.0.2"
                            size="small"
                            variant="outlined"
                            sx={{ color: 'white', borderColor: 'white', height: 20, fontSize: '0.75rem' }}
                        />
                    </Box>

                    {isDesktop ? (
                        // 👉 Desktop / Laptop: hiển thị 3 nút
                        <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={locale}
                            onChange={(_, val) => val && handleLanguageChange({ target: { value: val } })}
                            sx={{
                                mr: 2,
                                '& .MuiToggleButton-root': {
                                    color: 'white',
                                    borderColor: 'rgba(255,255,255,0.4)',
                                    px: 2,
                                    py: 0.5,
                                    textTransform: 'none',
                                    '&.Mui-selected': {
                                        color: 'white',
                                        bgcolor: 'rgba(255,255,255,0.2)',
                                        '&:hover': {
                                            bgcolor: 'rgba(255,255,255,0.3)',
                                        },
                                    },
                                    '&:hover': {
                                        bgcolor: 'rgba(255,255,255,0.1)',
                                    },
                                },
                            }}
                        >
                            <ToggleButton value="en">EN</ToggleButton>
                            <ToggleButton value="vi">VI</ToggleButton>
                            <ToggleButton value="cn">中文</ToggleButton>
                        </ToggleButtonGroup>
                    ) : (
                        // 👉 Mobile: dùng Select
                        <FormControl size="small" sx={{ m: 1, minWidth: 120 }}>
                            <Select
                                value={locale}
                                onChange={handleLanguageChange}
                                displayEmpty
                                sx={{
                                    color: 'white',
                                    '.MuiOutlinedInput-notchedOutline': { border: 0 },
                                }}
                                IconComponent={() => (
                                    <Globe size={20} style={{ color: 'white', marginRight: 8 }} />
                                )}
                            >
                                <MenuItem value="en">English</MenuItem>
                                <MenuItem value="vi">Tiếng Việt</MenuItem>
                                <MenuItem value="cn">中文</MenuItem>
                            </Select>
                        </FormControl>
                    )}

                    {activeUser && (
                        <Typography variant="body2" sx={{ mx: 2 }}>
                            {t('Hi')}: {activeUser.name} - {activeUser.dept}
                        </Typography>
                    )}

                    <IconButton color="inherit" onClick={logout}>
                        <LogOut size={20} />
                    </IconButton>
                </Toolbar>
            </AppBar>

            <Drawer
                variant="temporary"
                open={drawerOpen}
                onClose={handleDrawerToggle}
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box', bgcolor: 'primary.main', color: 'white' },
                }}
            >
                <Toolbar variant="dense" />
                <Box sx={{ overflow: 'auto' }}>
                    <List>
                        {filteredItems.map((item) => (
                            <ListItem key={item.title} disablePadding>
                                <ListItemButton component={Link} href={item.to} onClick={() => setDrawerOpen(false)}>
                                    <ListItemIcon sx={{ color: 'white' }}>
                                        {item.icon}
                                    </ListItemIcon>
                                    <ListItemText primary={t(item.title)} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                </Box>
            </Drawer>

            <Box component="main" sx={{
                flexGrow: 1,
                p: 0,
                m: 0,
                mt: 6,
                boxSizing: 'border-box',
            }}>
                {children}
            </Box>
        </Box>
    );
}
