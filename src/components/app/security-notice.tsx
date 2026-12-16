import type { ReactNode } from "react";

// Amber security warning strip — used on deposit/withdraw flows.
export function SecurityNotice({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
      <span aria-hidden className="mt-0.5 text-amber-400">⚠</span>
      <div className="text-[12px] leading-relaxed text-amber-200/90">{children}</div>
    </div>
  );
}

export function AddressPoisoningWarning() {
  return (
    <SecurityNotice>
      <strong className="text-amber-300">Protect your funds — address poisoning scam alert:</strong>
      <ul className="mt-1 list-disc space-y-0.5 pl-4">
        <li>Never copy a wallet address from your transaction history. Scammers send tiny dust amounts from look-alike addresses so their fake address appears in your history.</li>
        <li>Always copy the address from the original source and verify the <strong>first 6 and last 6 characters</strong> before sending.</li>
        <li>BeInGroup staff will never ask for your seed phrase or private keys — anyone who does is a scammer.</li>
      </ul>
    </SecurityNotice>
  );
}
