'use client';

import { useState, useEffect } from 'react';
import { useRouter } from '@/navigation';

export interface User {
    empno: string;
    name: string;
    dept: string;
    app_roles?: string | any[];
    [key: string]: any;
}

export function useAuth() {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const session = localStorage.getItem('ems_session');
        if (session) {
            try {
                const userData = JSON.parse(session);
                // Parse roles if they are in JSON string format
                let roles = [];
                try {
                    roles = Array.isArray(userData.app_roles)
                        ? userData.app_roles
                        : JSON.parse(userData.app_roles || '[]');
                } catch (e) {
                    console.warn('Invalid app_roles JSON', e);
                }

                const emsRole = roles.find((r: any) => r.app === 'vg-ems');

                setUser({
                    ...userData,
                    role: emsRole?.role || null
                });
            } catch (error) {
                console.error('Failed to parse session', error);
                localStorage.removeItem('ems_session');
                router.push('/');
            }
        } else {
            router.push('/');
        }
        setIsLoading(false);
    }, [router]);

    const logout = () => {
        localStorage.removeItem('ems_session');
        setUser(null);
        router.push('/');
    };

    return { user, isLoading, logout };
}
