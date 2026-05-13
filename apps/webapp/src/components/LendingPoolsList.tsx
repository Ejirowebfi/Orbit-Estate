'use client';
import { useEffect, useState } from 'react';
import { api } from '@orbit-estate/shared';
import type { LendingPool } from '@orbit-estate/shared';
import { LoadingSpinner, ErrorMessage } from '@/components/ui';
import { BorrowModal } from '@/components/BorrowModal';

export function LendingPoolsList() {
  const [pools, setPools] = useState<LendingPool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [borrowPool, setBorrowPool] = useState<LendingPool | null>(null);

  useEffect(() => {
    api.lending.pools()
      .then((res) => setPools(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;
  if (!pools.length) return <p className="text-gray-400">No lending pools found.</p>;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pools.map((pool) => (
          <div key={pool.id} className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <div className="flex justify-between items-start mb-3">
              <h2 className="text-base font-semibold">{pool.name}</h2>
              {pool.isPrivate && (
                <span className="text-xs bg-secondary/20 text-secondary px-2 py-1 rounded">Private</span>
              )}
            </div>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Deposits</span>
                <span>${pool.totalDeposits.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Borrowed</span>
                <span>${pool.totalBorrowed.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Interest Rate</span>
                <span>{(pool.interestRate * 100).toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Collateral Ratio</span>
                <span>{pool.collateralRatio}x</span>
              </div>
            </div>
            <button
              onClick={() => setBorrowPool(pool)}
              className="w-full py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 transition-colors"
            >
              Borrow
            </button>
          </div>
        ))}
      </div>
      {borrowPool && (
        <BorrowModal pool={borrowPool} onClose={() => setBorrowPool(null)} />
      )}
    </>
  );
}
