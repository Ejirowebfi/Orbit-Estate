'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@orbit-estate/shared';
import type { Property } from '@orbit-estate/shared';
import { LoadingSpinner, ErrorMessage } from '@/components/ui';

export function PropertiesList() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.properties.list()
      .then((res) => setProperties(res.data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;
  if (!properties.length) return <p className="text-gray-400">No properties found.</p>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {properties.map((p) => (
        <Link
          key={p.id}
          href={`/properties/${p.id}`}
          className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-primary transition-colors block"
        >
          <div className="flex justify-between items-start mb-3">
            <h2 className="text-base font-semibold">{p.name}</h2>
            <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded">{p.tokenSymbol}</span>
          </div>
          <p className="text-gray-400 text-sm mb-4">{p.location}</p>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Value</span>
            <span>${p.totalValue.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-400">Available</span>
            <span>{p.availableShares.toLocaleString()} / {p.totalShares.toLocaleString()} shares</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
