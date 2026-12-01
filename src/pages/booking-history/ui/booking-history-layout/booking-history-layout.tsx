import type { ReactNode } from 'react';
import { ROUTES } from '@/shared/const';
import { RentalMobileNavigation, RentalNavigation } from '@/widgets/navigation';
import styles from './booking-history-layout.module.css';

const links = [
    { href: ROUTES.catalog, label: 'Каталог' },
    { href: ROUTES.pickup, label: 'Условия выдачи' },
    { href: ROUTES.bookingHistory, label: 'История броней', current: 'page' },
] as const;

export function BookingHistoryLayout({
    name,
    onLogout,
    children,
}: {
    name: string;
    onLogout: () => void;
    children: ReactNode;
}) {
    return (
        <>
            <header className={styles.header}>
                <div className={styles.container}>
                    <RentalNavigation
                        flush
                        homeHref={ROUTES.catalog}
                        links={links}
                        profile={{ name, onLogout }}
                    />
                </div>
            </header>
            <main className={`${styles.container} ${styles.page}`}>
                {children}
                <RentalMobileNavigation current="history" />
            </main>
        </>
    );
}
