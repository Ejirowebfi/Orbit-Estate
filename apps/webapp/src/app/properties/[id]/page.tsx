import { PropertyDetail } from '@/components/PropertyDetail';

export default function PropertyPage({ params }: { params: { id: string } }) {
  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      <PropertyDetail id={params.id} />
    </main>
  );
}
