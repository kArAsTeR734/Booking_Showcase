const options = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;
const localDate = new Intl.DateTimeFormat('sv-SE', options);

export function calendarDate(date: Date, timeZone?: string) {
    const formatter = timeZone
        ? new Intl.DateTimeFormat('sv-SE', { ...options, timeZone })
        : localDate;
    return formatter.format(date);
}
