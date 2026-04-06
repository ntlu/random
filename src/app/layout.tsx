import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getMessages } from 'next-intl/server';
import NextIntlProvider from "@/components/NextIntlProvider";
import { defaultLocale } from "@/navigation";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Random",
    description: "Employee Management System",
};

export const dynamic = 'force-static';

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const locale = defaultLocale;
    const locales = ['en', 'vi', 'cn',];
    const allMessages: Record<string, any> = {};

    for (const l of locales) {
        allMessages[l] = (await import(`../locales/${l}.json`)).default;
    }

    const initialMessages = allMessages[locale];

    return (
        <html lang={locale}>
            <body className={inter.className}>
                <NextIntlProvider
                    initialLocale={locale}
                    initialMessages={initialMessages}
                    allMessages={allMessages}
                >
                    <ThemeProvider>
                        {children}
                    </ThemeProvider>
                </NextIntlProvider>
            </body>
        </html>
    );
}
