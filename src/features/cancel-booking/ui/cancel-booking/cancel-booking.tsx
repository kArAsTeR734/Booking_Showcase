'use client';

import Link from 'next/link';
import { AlertDialog } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';
import { cancelBooking, getBooking, type Booking } from '@/entities/booking';
import { useSessionRecovery, useSessionStoreApi, type Session } from '@/entities/user';
import { MockApiError } from '@/shared/api';
import { ROUTES } from '@/shared/const';
import { Button } from '@/shared/ui';
import styles from './cancel-booking.module.css';

const messages = {
    cancel: 'Не удалось отменить бронь. Повторите отмену.',
    check: 'Не удалось проверить статус брони. Повторите проверку.',
    confirmed: 'Бронь по-прежнему подтверждена. Вы можете повторить отмену.',
};

export function CancelBooking({
    id,
    number,
    session,
    onCheckingChange,
    onResolved,
}: {
    id: string;
    number: string;
    session: Session;
    onCheckingChange: (checking: boolean) => void;
    onResolved: (booking: Booking | null) => void;
}) {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState<'cancel' | 'check' | null>(null);
    const [feedback, setFeedback] = useState<keyof typeof messages | null>(null);
    const operation = useRef<AbortController | null>(null);
    const runWithRecovery = useSessionRecovery();
    const sessionStore = useSessionStoreApi();

    useEffect(() => () => operation.current?.abort(), []);

    function handleOpenChange(next: boolean) {
        if (operation.current || feedback === 'check') return;
        setFeedback(null);
        setOpen(next);
    }

    async function handleConfirm() {
        if (operation.current) return;
        const controller = new AbortController();
        const { signal } = controller;
        operation.current = controller;
        let checking = feedback === 'check';
        const isCurrent = () => !signal.aborted && sessionStore.getState().session === session;
        const readStatus = (token: string) => getBooking(token, id, signal);
        const beginCheck = () => {
            if (!isCurrent()) return;
            checking = true;
            setPending('check');
            onCheckingChange(true);
        };

        setPending(checking ? 'check' : 'cancel');
        setFeedback(null);
        try {
            let booking: Booking;
            if (checking) {
                booking = await runWithRecovery(session, readStatus, { signal });
            } else {
                try {
                    booking = await runWithRecovery(
                        session,
                        (token) => cancelBooking(token, id, signal),
                        {
                            signal,
                            onUnauthorized: beginCheck,
                            afterRefresh: readStatus,
                        },
                    );
                } catch (error) {
                    if (
                        !(error instanceof MockApiError) ||
                        error.code !== 'BOOKING_NOT_CANCELLABLE' ||
                        !isCurrent()
                    )
                        throw error;
                    beginCheck();
                    booking = await runWithRecovery(session, readStatus, { signal });
                }
            }
            if (!isCurrent()) return;
            if (booking.historyStatus === 'confirmed') {
                onCheckingChange(false);
                setFeedback('confirmed');
            } else {
                setOpen(false);
                onResolved(booking);
            }
        } catch (error) {
            if (!isCurrent()) return;
            if (error instanceof MockApiError && error.status === 404) {
                setOpen(false);
                onResolved(null);
            } else {
                setFeedback(checking ? 'check' : 'cancel');
            }
        } finally {
            operation.current = null;
            if (!signal.aborted) setPending(null);
        }
    }

    const verifying = pending === 'check' || feedback === 'check';

    return (
        <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
            <AlertDialog.Trigger asChild>
                <Button variant="destructive">Отменить бронь</Button>
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
                <AlertDialog.Overlay className={styles.overlay} />
                <AlertDialog.Content className={styles.dialog} aria-busy={pending !== null}>
                    <AlertDialog.Title className={styles.title}>
                        Отмена бронирования
                    </AlertDialog.Title>
                    <AlertDialog.Description className={styles.description}>
                        {verifying
                            ? 'Проверка статуса брони после сбоя.'
                            : `Вы хотите отменить бронь #${number}?`}
                    </AlertDialog.Description>
                    {pending ? (
                        <p role="status">
                            {verifying ? 'Проверяем сессию и статус…' : 'Отменяем бронь…'}
                        </p>
                    ) : null}
                    {feedback ? <p role="alert">{messages[feedback]}</p> : null}
                    <div className={styles.actions}>
                        {feedback === 'check' ? (
                            <Button asChild variant="outline">
                                <Link href={ROUTES.bookingHistory}>К истории бронирований</Link>
                            </Button>
                        ) : (
                            <AlertDialog.Cancel asChild>
                                <Button variant="outline" disabled={pending !== null}>
                                    Оставить бронь
                                </Button>
                            </AlertDialog.Cancel>
                        )}
                        <Button
                            variant={verifying ? 'secondary' : 'destructive'}
                            disabled={pending !== null}
                            onClick={() => void handleConfirm()}
                        >
                            {verifying
                                ? 'Повторить проверку'
                                : feedback
                                  ? 'Повторить отмену'
                                  : 'Подтвердить отмену'}
                        </Button>
                    </div>
                </AlertDialog.Content>
            </AlertDialog.Portal>
        </AlertDialog.Root>
    );
}
