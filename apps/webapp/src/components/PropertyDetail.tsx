'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@orbit-estate/shared';
import type { Property } from '@orbit-estate/shared';
import { LoadingSpinner, ErrorMessage } from '@/components/ui';

export function PropertyDetail({ id }: { id: string }) {
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.properties.get(id)
      .then(setProperty)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;
  if (!property) return null;

  const ownershipPct = ((property.availableShares / property.totalShares) * 100).toFixed(1);
  const pricePerShare = property.totalValue / property.totalShares;

  return (
    <div>
      <Link href="/properties" className="text-sm text-gray-400 hover:text-white mb-6 inline-block">
        ← Back to Properties
      </Link>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold">{property.name}</h1>
          <p className="text-gray-400 mt-1">{property.location}</p>
        </div>
        <span className="bg-primary/20 text-primary px-3 py-1 rounded-lg text-sm font-mono">
          {property.tokenSymbol}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Stat label="Total Value" value={`$${property.totalValue.toLocaleString()}`} />
        <Stat label="Price / Share" value={`$${pricePerShare.toFixed(2)}`} />
        <Stat label="Available Shares" value={property.availableShares.toLocaleString()} />
        <Stat label="Available %" value={`${ownershipPct}%`} />
      </div>

      {/* Share availability bar */}
      <div className="mb-8">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span>Share Distribution</span>
          <span>{property.availableShares.toLocaleString()} / {property.totalShares.toLocaleString()}</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full"
            style={{ width: `${ownershipPct}%` }}
          />
        </div>
      </div>

      {property.metadata?.description && (
        <p className="text-gray-300 text-sm leading-relaxed">{property.metadata.description}</p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}
