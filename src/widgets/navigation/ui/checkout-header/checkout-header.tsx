'use client';
import Link from 'next/link';
import { useSessionStore } from '@/entities/user';
import { ROUTES } from '@/shared/const';
import { Button } from '@/shared/ui';
import styles from './checkout-header.module.css';
export function CheckoutHeader() {
    const session = useSessionStore((state) => state.session);
    const logout = useSessionStore((state) => state.logout);
    return (
        <header className={styles.header}>
            <Link href={ROUTES.catalog} className={styles.brand}>
                NORTH RENT
            </Link>
            <span>Защищённое оформление</span>
            {session ? (
                <div>
                    {session.user.name}{' '}
                    <Button variant="ghost" onClick={logout}>
                        Выйти
                    </Button>
                </div>
            ) : null}
        </header>
    );
}
