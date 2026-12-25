import type { LanguageCode, VerificationStatus } from "@/types/audit";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const styles: Record<
    VerificationStatus,
    { label: string; cls: string; Icon: typeof CheckCircle2 }
  > = {
    verified: {
      label: "Verified",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Icon: CheckCircle2,
    },
    contradicted: {
      label: "Contradiction",
      cls: "bg-amber-50 text-amber-800 border-amber-300",
      Icon: AlertTriangle,
    },
    needs_clarification: {
      label: "Needs Clarification",
      cls: "bg-sky-50 text-sky-700 border-sky-200",
      Icon: Clock,
    },
    rejected: {
      label: "Superseded",
      cls: "bg-slate-100 text-slate-500 border-slate-200",
      Icon: XCircle,
    },
  };

  const { label, cls, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function LanguageBadge({ language }: { language: LanguageCode }) {
  const map: Record<LanguageCode, { label: string; cls: string }> = {
    "hi-IN": {
      label: "हिन्दी • Hindi",
      cls: "bg-orange-50 text-orange-700 border-orange-200",
    },
    "kn-IN": {
      label: "ಕನ್ನಡ • Kannada",
      cls: "bg-purple-50 text-purple-700 border-purple-200",
    },
    "en-IN": {
      label: "English",
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
  };
  const { label, cls } = map[language] || map["en-IN"];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}
