'use client';
import { useState } from 'react';
import { api, useWallet } from '@orbit-estate/shared';
import type { LendingPool } from '@orbit-estate/shared';

interface Props {
  pool: LendingPool;
  onClose: () => void;
}

export function BorrowModal({ pool, onClose }: Props) {
  const { address, connected, connect } = useWallet();
  const [amount, setAmount] = useState('');
  const [collateralPropertyId, setCollateralPropertyId] = useState('');
  const [collateralValue, setCollateralValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const minCollateral = Number(amount) * pool.collateralRatio;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!address) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.lending.borrow(pool.id, {
        borrower: address,
        amount: Number(amount),
        collateralPropertyId,
        collateralValue: Number(collateralValue),
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Borrow failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold">Borrow from {pool.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl leading-none">×</button>
        </div>

        {success ? (
          <div className="text-center py-6">
            <p className="text-green-400 font-medium mb-4">Borrow request submitted!</p>
            <button onClick={onClose} className="px-6 py-2 bg-primary rounded-lg text-sm">Close</button>
          </div>
        ) : !connected ? (
          <div className="text-center py-6">
            <p className="text-gray-400 text-sm mb-4">Connect your wallet to borrow.</p>
            <button onClick={connect} className="px-6 py-2 bg-primary rounded-lg text-sm font-medium">
              Connect Wallet
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Borrow Amount (USD)</label>
              <input
                type="number"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
                placeholder="10000"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Collateral Property ID</label>
              <input
                type="text"
                required
                value={collateralPropertyId}
                onChange={(e) => setCollateralPropertyId(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
                placeholder="property-uuid"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Collateral Value (USD)
                {amount && (
                  <span className="text-gray-500 ml-2">min ${minCollateral.toLocaleString()}</span>
                )}
              </label>
              <input
                type="number"
                min={minCollateral || 1}
                required
                value={collateralValue}
                onChange={(e) => setCollateralValue(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
                placeholder="15000"
              />
            </div>
            <div className="text-xs text-gray-500 bg-gray-800 rounded-lg p-3">
              <div className="flex justify-between"><span>Interest Rate</span><span>{(pool.interestRate * 100).toFixed(1)}%</span></div>
              <div className="flex justify-between mt-1"><span>Required Collateral Ratio</span><span>{pool.collateralRatio}x</span></div>
              <div className="flex justify-between mt-1"><span>Borrowing as</span><span className="font-mono text-gray-400">{address?.slice(0, 8)}…</span></div>
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-primary rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting…' : 'Confirm Borrow'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
