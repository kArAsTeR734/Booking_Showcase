'use client';
import Link from 'next/link';
import { Button } from '@/shared/ui';
import { ROUTES } from '@/shared/const';
export default function ErrorPage({
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <main>
            <h1>Не удалось открыть страницу</h1>
            <p>Попробуйте восстановить экран.</p>
            <Button onClick={reset}>Повторить</Button> <Link href={ROUTES.catalog}>В каталог</Link>
        </main>
    );
}
