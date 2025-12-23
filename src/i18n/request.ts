import { getRequestConfig } from 'next-intl/server';
import { locales, defaultLocale } from '../navigation';

export default getRequestConfig(async ({ requestLocale }) => {
    // In static export without prefixes, we use the default locale for pre-rendering
    const locale = defaultLocale;

    return {
        locale,
        messages: (await import(`../locales/${locale}.json`)).default
    };
});
