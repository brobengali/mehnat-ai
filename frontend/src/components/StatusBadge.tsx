import type { LanguageCode, VerificationStatus } from "@/types/audit";
import { AlertCircle, CheckCircle2, Clock, MinusCircle } from "lucide-react";

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const styles: Record<
    VerificationStatus,
    { label: string; cls: string; Icon: typeof CheckCircle2 }
  > = {
    verified: {
      label: "Verified",
      cls: "bg-[#047857]/10 text-[#047857] border-[#047857]/20",
      Icon: CheckCircle2,
    },
    contradicted: {
      label: "Needs review",
      cls: "bg-[#B45309]/10 text-[#B45309] border-[#B45309]/20",
      Icon: AlertCircle,
    },
    needs_clarification: {
      label: "Provisional",
      cls: "bg-[#1D4ED8]/10 text-[#1D4ED8] border-[#1D4ED8]/20",
      Icon: Clock,
    },
    rejected: {
      label: "Superseded",
      cls: "bg-slate-100 text-[#475467] border-[#E2E8F0]",
      Icon: MinusCircle,
    },
  };

  const { label, cls, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function LanguageBadge({ language }: { language: LanguageCode }) {
  const map: Record<LanguageCode, string> = {
    "hi-IN": "Hindi",
    "kn-IN": "Kannada",
    "en-IN": "English",
  };
  return (
    <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-[#F5F7FB] px-2 py-0.5 text-xs font-medium text-[#475467]">
      {map[language] || "English"}
    </span>
  );
}
