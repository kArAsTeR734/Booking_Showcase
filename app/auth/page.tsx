import { AuthPage } from '@/pages/auth';
import { getSafeReturnTo } from '@/shared/const';

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
    const value = (await searchParams).returnTo;
    return <AuthPage returnTo={getSafeReturnTo(typeof value === 'string' ? value : undefined)} />;
}
