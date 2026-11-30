import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '../button/button';
import { DateRangePicker } from './date-range-picker';

describe('DateRangePicker trigger', () => {
    const value = { start: '2026-09-14', end: '2026-09-17' };

    it('сохраняет стандартную кнопку, если своя не передана', () => {
        const html = renderToStaticMarkup(
            <DateRangePicker value={value} onValueChange={() => {}} />,
        );
        expect(html).toContain('Период аренды');
        expect(html).toContain('14');
    });

    it('использует переданную кнопку и отключает её вместе с выбором даты', () => {
        const html = renderToStaticMarkup(
            <DateRangePicker
                value={value}
                onValueChange={() => {}}
                disabled
                trigger={<Button>Изменить период</Button>}
            />,
        );
        expect(html).toContain('Изменить период');
        expect(html).toContain('disabled');
    });
});
