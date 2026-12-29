"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { AuditCase } from "@/types/audit";
import { fetchCaseById } from "@/lib/api";
import { WorkerDashboard } from "@/components/worker/WorkerDashboard";

export default function PersonalCasePage() {
  const params = useParams<{ id: string }>();
  const caseId = params?.id;
  const [auditCase, setAuditCase] = useState<AuditCase | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!caseId) return;
    fetchCaseById(caseId)
      .then(setAuditCase)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load wage case.")
      );
  }, [caseId]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#DFE5E8] bg-white p-6 text-center space-y-4">
          <p className="text-base font-bold text-[#B42318]">{error}</p>
          <Link
            href="/app/history"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white"
          >
            Back to your cases
          </Link>
        </div>
      </div>
    );
  }

  if (!auditCase) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#102A43] font-semibold">
          <Loader2 className="h-5 w-5 animate-spin text-[#A84B08]" />
          Loading your wage case…
        </div>
      </div>
    );
  }

  return <WorkerDashboard initialCase={auditCase} />;
}
