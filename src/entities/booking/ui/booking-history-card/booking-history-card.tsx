import { ArrowRight, CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { ROUTES } from '@/shared/const';
import { periodLabels, rubles } from '@/shared/lib';
import { ProductThumbnail } from '@/shared/ui';
import type { BookingHistoryItem } from '../../model/booking';
import { BookingStatusBadge } from '../booking-status-badge/booking-status-badge';
import styles from './booking-history-card.module.css';

export function BookingHistoryCard({ booking }: { booking: BookingHistoryItem }) {
    const { id, number, historyStatus, period, items, totals } = booking;
    const { range, duration } = periodLabels(period, { includeYear: true });
    const preview = items.find(({ imageSrc }) => imageSrc);

    return (
        <article className={styles.card}>
            <ProductThumbnail
                src={preview?.imageSrc}
                sizes="(max-width: 820px) 60px, 104px"
                className={styles.image}
            />
            <div className={styles.info}>
                <div className={styles.heading}>
                    <h2 className={styles.number}>Бронь #{number}</h2>
                    <BookingStatusBadge status={historyStatus} />
                </div>
                <p className={styles.details}>
                    <CalendarDays size={16} aria-hidden />
                    <span>
                        {range} · {duration} · {items.length} поз.
                    </span>
                </p>
                <p className={styles.items}>{items.map(({ name }) => name).join(', ')}</p>
            </div>
            <div className={styles.summary}>
                <p>
                    Итого <strong className={styles.total}>{rubles(totals.total)}</strong>
                </p>
                {historyStatus === 'confirmed' ? (
                    <Link
                        href={ROUTES.bookingDetail(id)}
                        className={styles.link}
                        aria-label={`Открыть бронь #${number}`}
                    >
                        Открыть <ArrowRight size={17} aria-hidden />
                    </Link>
                ) : null}
            </div>
        </article>
    );
}
