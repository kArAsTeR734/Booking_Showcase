import { BookingSuccessPage } from '@/pages/booking-success';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
    return <BookingSuccessPage id={(await params).id} />;
}
