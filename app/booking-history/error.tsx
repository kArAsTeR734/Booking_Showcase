'use client';

import { CircleAlert } from 'lucide-react';
import { Button, StatePanel } from '@/shared/ui';

export default function ErrorPage({ retry }: { retry: () => void }) {
    return (
        <main>
            <StatePanel
                headingAs="h1"
                icon={<CircleAlert />}
                title="Не удалось открыть историю бронирований"
                action={<Button onClick={retry}>Повторить</Button>}
            >
                Попробуйте загрузить страницу ещё раз.
            </StatePanel>
        </main>
    );
}
