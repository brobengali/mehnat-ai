import type { AuditCase } from "@/types/audit";
import type { UIStrings } from "@/lib/i18n";
import { Calendar, CheckCircle2, Clock, HardHat, MapPin, User } from "lucide-react";

interface Props {
  auditCase: AuditCase;
  copy: UIStrings;
}

export function WorkerOverview({ auditCase, copy }: Props) {
  const isFinalized = auditCase.ledger.status === "finalized";

  return (
    <section
      id="overview"
      className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F2454] text-white shrink-0">
              <HardHat className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-[#101828]">
                  {auditCase.worker_name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    isFinalized
                      ? "border-[#047857]/20 bg-[#047857]/10 text-[#047857]"
                      : "border-[#B45309]/25 bg-[#B45309]/10 text-[#B45309]"
                  }`}
                >
                  {isFinalized ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Clock className="h-3.5 w-3.5" />
                  )}
                  {isFinalized
                    ? copy.worker.statusFinalized
                    : copy.worker.statusPending}
                </span>
              </div>
              <p className="text-xs text-[#475467] mt-0.5">
                {auditCase.worker_origin}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3 text-sm">
            <div className="flex items-center gap-2 text-[#475467]">
              <MapPin className="h-4 w-4 text-[#1D4ED8] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-[#475467]">
                  {copy.worker.locationLabel}
                </span>
                <span className="block truncate font-semibold text-[#101828]">
                  {auditCase.work_location}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#475467]">
              <User className="h-4 w-4 text-[#1D4ED8] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-[#475467]">
                  {copy.worker.contractorLabel}
                </span>
                <span className="block truncate font-semibold text-[#101828]">
                  {auditCase.contractor_name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#475467]">
              <Calendar className="h-4 w-4 text-[#1D4ED8] shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wide text-[#475467]">
                  {copy.worker.periodLabel}
                </span>
                <span className="block truncate font-semibold text-[#101828]">
                  {auditCase.period_label}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle custom SVG illustration of an Indian construction site */}
        <div className="hidden sm:block shrink-0" aria-hidden="true">
          <svg
            width="210"
            height="108"
            viewBox="0 0 210 108"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="opacity-90"
          >
            <rect x="6" y="96" width="198" height="3" rx="1.5" fill="#E2E8F0" />
            {/* Building under construction */}
            <rect
              x="26"
              y="34"
              width="68"
              height="62"
              rx="4"
              fill="#F5F7FB"
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <line x1="26" y1="54" x2="94" y2="54" stroke="#CBD5E1" strokeWidth="1.2" />
            <line x1="26" y1="74" x2="94" y2="74" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect x="36" y="41" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="54" y="41" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="72" y="41" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="36" y="61" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="54" y="61" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            <rect x="72" y="61" width="12" height="8" rx="1.5" fill="#DBEAFE" />
            {/* Scaffolding poles */}
            <line x1="22" y1="26" x2="22" y2="96" stroke="#94A3B8" strokeWidth="1.5" />
            <line x1="98" y1="26" x2="98" y2="96" stroke="#94A3B8" strokeWidth="1.5" />
            {/* Tower Crane */}
            <line x1="148" y1="12" x2="148" y2="96" stroke="#0F2454" strokeWidth="2.5" />
            <line x1="108" y1="20" x2="188" y2="20" stroke="#0F2454" strokeWidth="2.5" />
            <line x1="148" y1="12" x2="118" y2="20" stroke="#64748B" strokeWidth="1.2" />
            <line x1="148" y1="12" x2="180" y2="20" stroke="#64748B" strokeWidth="1.2" />
            <rect x="174" y="21" width="12" height="7" rx="1.5" fill="#1D4ED8" />
            <line x1="120" y1="20" x2="120" y2="42" stroke="#1D4ED8" strokeWidth="1.4" />
            <rect x="113" y="42" width="14" height="10" rx="2" fill="#1D4ED8" fillOpacity="0.16" stroke="#1D4ED8" strokeWidth="1.4" />
            {/* Hardhat silhouette */}
            <circle cx="176" cy="76" r="8" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
            <path d="M166 76H186" stroke="#0F2454" strokeWidth="2" strokeLinecap="round" />
            <path d="M164 96C164 89 169 85 176 85C183 85 188 89 188 96" fill="#0F2454" fillOpacity="0.12" stroke="#0F2454" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
    </section>
  );
}
