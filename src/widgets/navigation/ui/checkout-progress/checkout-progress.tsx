import { ChevronRight } from 'lucide-react';
import styles from './checkout-progress.module.css';

type Step = 'cart' | 'checkout' | 'success';
export function CheckoutProgress({ current }: { current: Step }) {
    return (
        <ol className={styles.steps} aria-label="Этапы бронирования">
            <li className={styles.step} aria-current={current === 'cart' ? 'step' : undefined}>
                1&nbsp; Корзина <ChevronRight aria-hidden size={16} />
            </li>
            <li className={styles.step} aria-current={current === 'checkout' ? 'step' : undefined}>
                2&nbsp; Контакты <ChevronRight aria-hidden size={16} />
            </li>
            <li className={styles.step} aria-current={current === 'success' ? 'step' : undefined}>
                3&nbsp; Подтверждение
            </li>
        </ol>
    );
}
