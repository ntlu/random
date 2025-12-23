import { createNavigation } from 'next-intl/navigation';

export const locales = ['en', 'vi', 'cn'] as const;
export const defaultLocale = 'cn';

export const { Link, redirect, usePathname, useRouter } = createNavigation({
    locales,
    localePrefix: 'never'
});
