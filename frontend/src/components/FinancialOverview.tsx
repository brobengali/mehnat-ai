import type { WageLedger } from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";

interface Props {
  ledger: WageLedger;
  copy: UIStrings;
}

export function formatINR(value: number | string): string {
  const num = Number(value);
  if (Number.isNaN(num)) return `₹${value}`;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function FinancialOverview({ ledger, copy }: Props) {
  const isFinalized = ledger.status === "finalized";
  const total = Math.max(Number(ledger.total_expected_inr) || 0, 1);
  const received = Math.max(Number(ledger.payment_received_inr) || 0, 0);
  const advance = Math.max(Number(ledger.confirmed_advance_inr) || 0, 0);
  const remaining = Math.max(Number(ledger.outstanding_amount_inr) || 0, 0);

  const receivedPct = Math.min(100, (received / total) * 100);
  const advancePct = Math.min(100 - receivedPct, (advance / total) * 100);
  const remainingPct = Math.max(0, 100 - receivedPct - advancePct);

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Hero Outstanding Balance */}
        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                isFinalized
                  ? "border-[#047857]/20 bg-[#047857]/10 text-[#047857]"
                  : "border-[#B45309]/25 bg-[#B45309]/10 text-[#B45309]"
              }`}
            >
              {isFinalized
                ? copy.financial.verifiedBadge
                : copy.financial.provisionalBadge}
            </span>
          </div>

          <p className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F2454] tabular-nums transition-all duration-200">
            {ledger.outstanding_amount_inr === null
              ? "—"
              : formatINR(ledger.outstanding_amount_inr)}
          </p>
          <p className="text-sm font-semibold text-[#101828]">
            {isFinalized
              ? copy.financial.confirmedOutstanding
              : copy.financial.estimatedOutstanding}
          </p>
          <p className="text-xs text-[#475467]">
            {isFinalized
              ? copy.financial.readyToRequest
              : copy.financial.awaitingAttendance}
          </p>
        </div>

        {/* Breakdown + Proportional Distribution Bar */}
        <div className="lg:col-span-7 space-y-4 border-t border-[#E2E8F0] pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xs text-[#475467]">
                {copy.financial.totalEarnings}
              </p>
              <p className="mt-1 text-base font-bold text-[#101828] tabular-nums">
                {formatINR(ledger.total_expected_inr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475467]">
                {copy.financial.paymentReceived}
              </p>
              <p className="mt-1 text-base font-bold text-[#047857] tabular-nums">
                {formatINR(ledger.payment_received_inr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475467]">
                {copy.financial.advanceDeducted}
              </p>
              <p className="mt-1 text-base font-bold text-[#475467] tabular-nums">
                {formatINR(ledger.confirmed_advance_inr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#475467]">
                {copy.financial.remainingBalance}
              </p>
              <p
                className={`mt-1 text-base font-bold tabular-nums ${
                  remaining > 0 ? "text-[#B91C1C]" : "text-[#047857]"
                }`}
              >
                {ledger.outstanding_amount_inr === null
                  ? "—"
                  : formatINR(ledger.outstanding_amount_inr)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#475467]">
              <span>{copy.financial.distributionTitle}</span>
              <span className="tabular-nums">
                {Math.round(receivedPct)}% paid
              </span>
            </div>
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-[#F5F7FB] border border-[#E2E8F0]"
              role="img"
              aria-label="Payment distribution bar"
            >
              <div
                className="bg-[#047857] transition-all duration-200"
                style={{ width: `${receivedPct}%` }}
                title={`${copy.financial.paymentReceived}: ${formatINR(received)}`}
              />
              <div
                className="bg-[#94A3B8] transition-all duration-200"
                style={{ width: `${advancePct}%` }}
                title={`${copy.financial.advanceDeducted}: ${formatINR(advance)}`}
              />
              <div
                className="bg-[#1D4ED8] transition-all duration-200"
                style={{ width: `${remainingPct}%` }}
                title={`${copy.financial.remainingBalance}: ${formatINR(remaining)}`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#475467]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#047857]" />
                {copy.financial.paymentReceived}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#94A3B8]" />
                {copy.financial.advanceDeducted}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1D4ED8]" />
                {copy.financial.remainingBalance}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
