'use client';

import { useQuery } from '@tanstack/react-query';
import { CircleAlert, History, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { BookingHistoryCard, bookingKeys, getBookingHistory } from '@/entities/booking';
import { useSessionRecovery, useSessionStore, type Session } from '@/entities/user';
import { ROUTES } from '@/shared/const';
import { Button, SelectField, StatePanel, TextField } from '@/shared/ui';
import {
    cancelledHistoryFilters,
    defaultHistoryFilters,
    historyPeriods,
    historyStatuses,
    selectBookingHistory,
} from '../../model/history-filters';
import { BookingHistoryLayout } from '../booking-history-layout/booking-history-layout';
import styles from './booking-history-page.module.css';

type HistoryView = 'recent' | 'cancelled';

export function BookingHistoryPage({ initialView }: { initialView: HistoryView }) {
    const session = useSessionStore((state) => state.session);
    const logout = useSessionStore((state) => state.logout);
    if (!session) return <p role="status">Проверяем сессию…</p>;

    return (
        <BookingHistoryLayout
            name={`${session.user.name} ${session.user.surname}`}
            onLogout={logout}
        >
            <HistoryList
                key={`${session.user.id}:${initialView}`}
                session={session}
                initialView={initialView}
            />
        </BookingHistoryLayout>
    );
}

function HistoryList({ session, initialView }: { session: Session; initialView: HistoryView }) {
    const [filters, setFilters] = useState(
        initialView === 'cancelled' ? cancelledHistoryFilters : defaultHistoryFilters,
    );
    const runWithRecovery = useSessionRecovery();
    const query = useQuery({
        queryKey: bookingKeys.list(session.user.id),
        queryFn: ({ signal }) =>
            runWithRecovery(session, (token) => getBookingHistory(token, signal), { signal }),
        retry: false,
        refetchOnMount: 'always',
    });
    const bookings = query.data;
    const history = bookings
        ? selectBookingHistory(bookings, filters, new Date(query.dataUpdatedAt))
        : null;

    return (
        <>
            <div className={styles.intro}>
                <div>
                    <p className={styles.eyebrow}>Защищённый маршрут · Личный кабинет</p>
                    <h1>История бронирований</h1>
                    <p className={styles.description}>
                        Все брони одного клиента, статусы и состав заказа.
                    </p>
                </div>
                <Button asChild>
                    <Link href={ROUTES.catalog}>
                        <Plus aria-hidden /> Новая бронь
                    </Link>
                </Button>
            </div>
            <div className={styles.filters} role="group" aria-label="Фильтры бронирований">
                <TextField
                    id="booking-history-search"
                    type="search"
                    label="Номер брони или позиция"
                    icon={<Search size={18} />}
                    value={filters.search}
                    onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                />
                <SelectField
                    label="Статус"
                    options={historyStatuses}
                    value={filters.status}
                    onValueChange={(value) => {
                        const status = historyStatuses.find(
                            (option) => option.value === value,
                        )?.value;
                        if (status) setFilters({ ...filters, status });
                    }}
                />
                <SelectField
                    label="Период"
                    options={historyPeriods}
                    value={filters.period}
                    onValueChange={(value) => {
                        const period = historyPeriods.find(
                            (option) => option.value === value,
                        )?.value;
                        if (period) setFilters({ ...filters, period });
                    }}
                />
            </div>
            {query.fetchStatus === 'paused' ? (
                <p role="status">Ждём подключения, чтобы загрузить бронирования…</p>
            ) : query.isFetching || query.isPending ? (
                <p role="status">Загружаем бронирования…</p>
            ) : query.isError || !history ? (
                <StatePanel
                    headingAs="h2"
                    icon={<CircleAlert />}
                    title="Не удалось загрузить историю"
                    action={<Button onClick={() => void query.refetch()}>Повторить</Button>}
                >
                    <p role="alert">Проверьте подключение и повторите запрос.</p>
                </StatePanel>
            ) : (
                <>
                    <dl className={styles.summary} aria-label="Сводка за выбранный период">
                        <div>
                            <dt>Активные</dt>
                            <dd>{history.summary.active}</dd>
                        </div>
                        <div>
                            <dt>Завершено</dt>
                            <dd>{history.summary.completed}</dd>
                        </div>
                        <div>
                            <dt>Дней в маршрутах</dt>
                            <dd>{history.summary.days}</dd>
                        </div>
                    </dl>
                    {history.visible.length ? (
                        <ul className={styles.cards} aria-label="Бронирования">
                            {history.visible.map((booking) => (
                                <li key={booking.id}>
                                    <BookingHistoryCard booking={booking} />
                                </li>
                            ))}
                        </ul>
                    ) : bookings?.length ? (
                        <StatePanel
                            headingAs="h2"
                            icon={<Search />}
                            title="По этим фильтрам броней нет"
                            action={
                                <Button
                                    onClick={() =>
                                        setFilters({ ...defaultHistoryFilters, period: 'all' })
                                    }
                                >
                                    Сбросить фильтры
                                </Button>
                            }
                        >
                            Очистите поиск и покажите все статусы за всё время.
                        </StatePanel>
                    ) : (
                        <StatePanel
                            headingAs="h2"
                            icon={<History />}
                            title="У вас пока нет бронирований"
                            action={
                                <Button asChild>
                                    <Link href={ROUTES.catalog}>В каталог</Link>
                                </Button>
                            }
                        >
                            Выберите снаряжение в каталоге, чтобы оформить первую бронь.
                        </StatePanel>
                    )}
                </>
            )}
        </>
    );
}
