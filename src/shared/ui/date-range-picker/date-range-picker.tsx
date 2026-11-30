'use client';

import { CalendarDays, ChevronDown, PencilLine } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { formatDateRange, type DateRange } from '../../lib';
import { Button } from '../button/button';
import { TextField } from '../text-field/text-field';
import { validateDateRange } from './validate-date-range';
import styles from './date-range-picker.module.css';

type DateRangePickerProps = {
    value: DateRange | null;
    onValueChange: (value: DateRange) => void;
    label?: string;
    shortSummary?: string;
    duration?: string;
    header?: boolean;
    allowSameDay?: boolean;
    disabled?: boolean;
    trigger?: ReactElement;
};

export function DateRangePicker({
    value,
    onValueChange,
    label = 'Период аренды',
    shortSummary,
    duration,
    header = false,
    allowSameDay = true,
    disabled = false,
    trigger,
}: DateRangePickerProps) {
    const id = useId();
    const [open, setOpen] = useState(false);
    const [start, setStart] = useState('');
    const [errors, setErrors] = useState<{ start?: string; end?: string }>({});
    const rangeSummary = shortSummary ?? (value ? formatDateRange(value) : 'Выберите даты');

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (disabled) return;
        const fields = new FormData(event.currentTarget);
        const end = fields.get('end');

        const nextErrors = validateDateRange(start, end, allowSameDay);
        if (nextErrors.start || nextErrors.end || typeof end !== 'string') {
            setErrors(nextErrors);
            return;
        }
        onValueChange({ start, end });
        setOpen(false);
    }

    return (
        <Popover.Root
            open={open}
            onOpenChange={(next) => {
                if (next) {
                    setStart(value?.start ?? '');
                    setErrors({});
                }
                setOpen(next);
            }}
        >
            <Popover.Trigger asChild disabled={disabled}>
                {trigger ?? (
                    <Button
                        disabled={disabled}
                        variant={header ? 'ghost' : 'outline'}
                        className={styles.trigger}
                        data-header={header}
                        data-responsive={Boolean(shortSummary)}
                        aria-label={
                            shortSummary || header ? `${label}. ${rangeSummary}` : undefined
                        }
                    >
                        <CalendarDays aria-hidden className={styles.calendar} />
                        {header ? (
                            rangeSummary
                        ) : (
                            <span className={styles.summary}>
                                <span className={styles.label}>{label}</span>
                                {duration && <span className={styles.duration}>{duration}</span>}
                                <span className={styles.value}>{rangeSummary}</span>
                                {shortSummary && (
                                    <span className={styles.shortSummary}>{shortSummary}</span>
                                )}
                            </span>
                        )}
                        {!header && <ChevronDown aria-hidden className={styles.chevron} />}
                        {!header && shortSummary && (
                            <PencilLine aria-hidden className={styles.edit} />
                        )}
                    </Button>
                )}
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="start"
                    sideOffset={6}
                    aria-label={label}
                    className={styles.popover}
                >
                    <form onSubmit={handleSubmit} className={styles.form}>
                        <TextField
                            id={`${id}-start`}
                            name="start"
                            type="date"
                            label="Дата выдачи"
                            value={start}
                            error={errors.start}
                            onChange={(event) => {
                                setStart(event.currentTarget.value);
                                setErrors({});
                            }}
                            required
                        />
                        <TextField
                            id={`${id}-end`}
                            name="end"
                            type="date"
                            label="Дата возврата"
                            defaultValue={value?.end}
                            min={start || undefined}
                            error={errors.end}
                            onChange={() => setErrors({})}
                            required
                        />
                        <Button type="submit" variant="secondary" disabled={disabled}>
                            Применить
                        </Button>
                    </form>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
