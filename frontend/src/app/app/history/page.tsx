"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { CaseSummary } from "@/types/audit";
import { deletePersonalCase, listPersonalCases } from "@/lib/api";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export default function CaseHistoryPage() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPersonalCases()
      .then(setCases)
      .catch(() => setCases([]))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    await deletePersonalCase(id);
    setCases((prev) => prev.filter((c) => c.case_id !== id));
  }

  return (
    <div className="min-h-screen bg-[#FAF8F3] flex flex-col">
      <SiteNav />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#102A43]">Previous Wage Records</h1>
            <p className="text-sm text-[#526574]">
              Manage or delete your personal wage cases at any time.
            </p>
          </div>
          <Link
            href="/start"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F59E32] px-4 text-sm font-bold text-[#081F33]"
          >
            <Plus className="h-4 w-4" /> New case
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-6 flex items-center gap-3 text-sm text-[#526574]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading history…
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border border-[#DFE5E8] bg-white p-8 text-center space-y-3">
            <p className="text-base font-semibold text-[#102A43]">No saved personal records yet.</p>
            <Link
              href="/start"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white"
            >
              Create your first wage check
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {cases.map((c) => (
              <div
                key={c.case_id}
                className="rounded-2xl border border-[#DFE5E8] bg-white p-5 flex items-center justify-between gap-4"
              >
                <Link href={`/app/case/${c.case_id}`} className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-[#102A43] truncate">{c.worker_name}</p>
                  <p className="text-sm text-[#526574]">
                    {c.period_label} • {c.work_type} •{" "}
                    {c.outstanding_amount_inr === null
                      ? "Insufficient info"
                      : `₹${new Intl.NumberFormat("en-IN").format(c.outstanding_amount_inr)}`}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(c.case_id)}
                  aria-label={`Delete ${c.worker_name}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DFE5E8] text-[#B42318] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
