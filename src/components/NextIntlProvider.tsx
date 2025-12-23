'use client';

import { NextIntlClientProvider } from 'next-intl';
import React, { useState, useEffect } from 'react';

export default function NextIntlProvider({
    children,
    initialMessages,
    initialLocale,
    allMessages
}: {
    children: React.ReactNode;
    initialMessages: any;
    initialLocale: string;
    allMessages: Record<string, any>;
}) {
    const [locale, setLocale] = useState(initialLocale);
    const [messages, setMessages] = useState(initialMessages);

    useEffect(() => {
        // Detect locale from sessionStorage on mount
        const storedLocale = sessionStorage.getItem('locale');
        if (storedLocale && allMessages[storedLocale]) {
            setLocale(storedLocale);
            setMessages(allMessages[storedLocale]);
        }

        // Listen for custom event to switch locale
        const handleLocaleChange = (e: any) => {
            const newLocale = e.detail;
            if (allMessages[newLocale]) {
                setLocale(newLocale);
                setMessages(allMessages[newLocale]);
                sessionStorage.setItem('locale', newLocale);
            }
        };

        window.addEventListener('switch-locale', handleLocaleChange);
        return () => window.removeEventListener('switch-locale', handleLocaleChange);
    }, [allMessages]);

    return (
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
            {children}
        </NextIntlClientProvider>
    );
}
