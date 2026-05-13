import { PropertiesList } from '@/components/PropertiesList';

export default function PropertiesPage() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-8">Properties</h1>
      <PropertiesList />
    </main>
  );
}
