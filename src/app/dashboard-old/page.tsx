'use client';

export const dynamic = 'force-static';


import PageLayout from '@/components/PageLayout';
import DashboardContent from './DashboardContent';

export default function DashboardPage() {
    return (
        <PageLayout>
            <DashboardContent />
        </PageLayout>
    );
}
