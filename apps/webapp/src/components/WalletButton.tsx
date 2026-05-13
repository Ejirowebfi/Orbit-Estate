'use client';
import { useWallet } from '@orbit-estate/shared';
import { formatStellarAddress } from '@orbit-estate/shared';

export function WalletButton() {
  const { address, connected, connecting, error, connect, disconnect } = useWallet();

  if (connecting) {
    return (
      <button disabled className="px-4 py-2 rounded-lg bg-gray-700 text-gray-400 text-sm">
        Connecting…
      </button>
    );
  }

  if (connected && address) {
    return (
      <button
        onClick={disconnect}
        className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-600 text-sm hover:border-red-500 hover:text-red-400 transition-colors"
        title="Click to disconnect"
      >
        {formatStellarAddress(address)}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-red-400">{error}</span>}
      <button
        onClick={connect}
        className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 transition-colors"
      >
        Connect Wallet
      </button>
    </div>
  );
}
