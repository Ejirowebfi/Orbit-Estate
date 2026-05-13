import Link from 'next/link';
import { WalletButton } from './WalletButton';

export function Header() {
  return (
    <header className="border-b border-gray-800 bg-gray-950">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-lg font-bold text-white">
            Orbit<span className="text-primary">Estate</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/properties" className="text-gray-400 hover:text-white transition-colors">
              Properties
            </Link>
            <Link href="/lending" className="text-gray-400 hover:text-white transition-colors">
              Lending
            </Link>
          </nav>
        </div>
        <WalletButton />
      </div>
    </header>
  );
}
