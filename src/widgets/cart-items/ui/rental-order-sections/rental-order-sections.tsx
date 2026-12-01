import type { ReactNode } from 'react';
import styles from './rental-order-sections.module.css';

export function RentalOrderSections({
    period,
    children,
    services,
}: {
    period?: ReactNode;
    children: ReactNode;
    services: ReactNode;
}) {
    return (
        <div className={styles.blocks}>
            {period ? <section aria-label="Период аренды">{period}</section> : null}
            <section className={styles.panel}>
                <h2>Снаряжение</h2>
                <div className={styles.lines}>{children}</div>
            </section>
            <section className={styles.panel}>
                <h2>Дополнительно</h2>
                <div className={styles.services}>{services}</div>
            </section>
        </div>
    );
}
