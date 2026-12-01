import { CalendarDays, MountainSnow, Search, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Button } from '@/shared/ui';
import { RentalProfileMenu, type RentalProfile } from '../rental-profile-menu/rental-profile-menu';
import styles from './rental-navigation.module.css';

type CatalogControls = {
    profile?: never;
    cartHref: string;
    cartCount?: number;
    searchHref: string;
    cartControl?: ReactNode;
} & (
    | { dateControl: ReactNode; dates?: never }
    | { dateControl?: never; dates: { href: string; label: string } }
);

type RentalNavigationProps = {
    homeHref: string;
    links: readonly { href: string; label: string; current?: 'page' | 'section' }[];
    compact?: boolean;
    flush?: boolean;
} & (CatalogControls | { profile: RentalProfile });

export function RentalNavigation({
    homeHref,
    links,
    compact = false,
    flush = false,
    ...controls
}: RentalNavigationProps) {
    return (
        <nav
            aria-label={compact ? 'Мобильная навигация проката' : 'Навигация проката'}
            className={styles.nav}
            data-compact={compact}
            data-flush={flush}
        >
            <Link href={homeHref} className={styles.brand} aria-label="Северный прокат">
                <MountainSnow aria-hidden className={styles.brandIcon} />
                <span className={styles.desktop}>Северный прокат</span>
                <span className={styles.mobile}>Север</span>
            </Link>
            <ul className={styles.links}>
                {links.map(({ href, label, current }) => (
                    <li key={href}>
                        <Link
                            href={href}
                            aria-current={current === 'page' ? 'page' : undefined}
                            data-active={Boolean(current)}
                        >
                            {label}
                        </Link>
                    </li>
                ))}
            </ul>
            {controls.profile ? (
                <RentalProfileMenu {...controls.profile} />
            ) : (
                <CatalogNavigationTools {...controls} />
            )}
        </nav>
    );
}

function CatalogNavigationTools({
    dates,
    cartHref,
    cartCount,
    searchHref,
    dateControl,
    cartControl,
}: CatalogControls) {
    const cartLabel = cartCount === undefined ? 'Корзина' : `Корзина · ${cartCount}`;
    return (
        <>
            <div className={styles.desktopTools}>
                {dateControl !== undefined ? (
                    dateControl
                ) : dates ? (
                    <Button asChild variant="ghost" size="sm" className={styles.date}>
                        <Link href={dates.href}>
                            <CalendarDays aria-hidden />
                            {dates.label}
                        </Link>
                    </Button>
                ) : null}
                {cartControl ?? (
                    <Button asChild size="sm" className={styles.cart}>
                        <Link href={cartHref}>
                            <ShoppingBag aria-hidden />
                            {cartLabel}
                        </Link>
                    </Button>
                )}
            </div>
            <div className={styles.mobileTools}>
                <Button asChild variant="ghost" size="icon">
                    <Link href={searchHref} aria-label="Поиск по каталогу">
                        <Search aria-hidden />
                    </Link>
                </Button>
                <Button asChild variant="ghost" size="icon" className={styles.mobileCart}>
                    <Link href={cartHref} aria-label={cartLabel}>
                        <ShoppingBag aria-hidden />
                    </Link>
                </Button>
            </div>
        </>
    );
}
