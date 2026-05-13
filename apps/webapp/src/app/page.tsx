export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-6xl mx-auto px-6 py-20">
        <h1 className="text-5xl font-bold text-primary mb-4">Orbit Estate</h1>
        <p className="text-xl text-gray-400 mb-12">
          Decentralized real estate finance on the Stellar blockchain.
          Fractional ownership meets DeFi lending.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FeatureCard
            title="Tokenized Properties"
            description="Fractional ownership of real-world real estate assets with KYC/AML compliance."
          />
          <FeatureCard
            title="DeFi Lending"
            description="Use tokenized properties as collateral in decentralized lending pools."
          />
          <FeatureCard
            title="Stellar Native"
            description="Built for Stellar's fast, low-cost transactions and institutional features."
          />
        </div>
      </div>
    </main>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      <p className="text-gray-400 text-sm">{description}</p>
    </div>
  );
}
