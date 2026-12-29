"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FolderOpen, Loader2, Plus } from "lucide-react";
import type { CaseSummary } from "@/types/audit";
import { listPersonalCases } from "@/lib/api";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function PersonalAppHomePage() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPersonalCases()
      .then(setCases)
      .catch(() => setCases([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-[#102A43]">Your Wage Dashboard</h1>
            <p className="text-sm text-[#526574]">
              Personal wage cases are isolated from the sample demonstration.
            </p>
          </div>
          <Link
            href="/app/new"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F59E32] px-5 text-sm font-bold text-[#081F33]"
          >
            <Plus className="h-4 w-4" /> New wage check
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-8 flex items-center gap-3 text-sm font-semibold text-[#526574]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading your saved cases…
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-8 sm:p-12 text-center space-y-4">
            <FolderOpen className="h-10 w-10 text-[#526574] mx-auto" />
            <h2 className="text-xl font-bold text-[#102A43]">No personal wage cases yet</h2>
            <p className="max-w-md mx-auto text-sm text-[#526574]">
              Start a new wage check in your preferred language, or explore the sample
              demonstration first.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                href="/start"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F59E32] px-6 text-sm font-bold text-[#081F33]"
              >
                Check my wages <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/demo"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-6 text-sm font-semibold text-[#102A43]"
              >
                Try interactive demo
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => (
              <Link
                key={c.case_id}
                href={`/app/case/${c.case_id}`}
                className="block rounded-2xl border border-[#DFE5E8] bg-white p-5 hover:border-[#102A43]/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-bold text-[#102A43]">{c.worker_name}</p>
                    <p className="text-sm text-[#526574]">
                      {c.period_label} • {c.work_type} • {c.evidence_count} record(s)
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-xl font-extrabold text-[#A84B08]">
                      {c.outstanding_amount_inr === null
                        ? "—"
                        : `₹${new Intl.NumberFormat("en-IN").format(c.outstanding_amount_inr)}`}
                    </p>
                    <span className="text-xs font-semibold text-[#526574]">
                      {c.status === "finalized" ? "Confirmed" : "Needs review"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
