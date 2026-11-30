import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CheckoutProgress } from './checkout-progress';
it('отмечает текущий этап и показывает все три шага', () => {
    const html = renderToStaticMarkup(<CheckoutProgress current="success" />);
    expect(html).toContain('Корзина');
    expect(html).toContain('Контакты');
    expect(html).toContain('Подтверждение');
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
});
