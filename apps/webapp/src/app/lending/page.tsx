import { LendingPoolsList } from '@/components/LendingPoolsList';

export default function LendingPage() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold mb-8">Lending Pools</h1>
      <LendingPoolsList />
    </main>
  );
}
