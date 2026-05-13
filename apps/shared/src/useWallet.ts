'use client';
import { useState, useEffect, useCallback } from 'react';

export interface WalletState {
  address: string | null;
  network: string | null;
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

export function useWallet() {
  const [state, setState] = useState<WalletState>({
    address: null,
    network: null,
    connected: false,
    connecting: false,
    error: null,
  });

  const connect = useCallback(async () => {
    setState((s) => ({ ...s, connecting: true, error: null }));
    try {
      // Dynamic import so it doesn't break SSR
      const freighter = await import('@stellar/freighter-api');
      const connected = await freighter.isConnected();
      if (!connected) {
        setState((s) => ({ ...s, connecting: false, error: 'Freighter not installed' }));
        return;
      }
      const { address } = await freighter.getAddress();
      const { networkPassphrase } = await freighter.getNetwork();
      setState({ address, network: networkPassphrase, connected: true, connecting: false, error: null });
    } catch (e) {
      setState((s) => ({ ...s, connecting: false, error: String(e) }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setState({ address: null, network: null, connected: false, connecting: false, error: null });
  }, []);

  // Auto-reconnect if already authorized
  useEffect(() => {
    import('@stellar/freighter-api')
      .then(async (freighter) => {
        const connected = await freighter.isConnected();
        if (!connected) return;
        const { address } = await freighter.getAddress();
        const { networkPassphrase } = await freighter.getNetwork();
        setState({ address, network: networkPassphrase, connected: true, connecting: false, error: null });
      })
      .catch(() => {});
  }, []);

  return { ...state, connect, disconnect };
}
