"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { AuditCase } from "@/types/audit";
import { fetchDemoCase, getDemoSessionId, resetDemoCase } from "@/lib/api";
import { WorkerDashboard } from "@/components/worker/WorkerDashboard";

export default function DemoPage() {
  const [sessionId, setSessionId] = useState<string>("default");
  const [demoCase, setDemoCase] = useState<AuditCase | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (sid: string) => {
    setError(null);
    try {
      const data = await fetchDemoCase(sid);
      setDemoCase(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load demonstration.");
    }
  }, []);

  useEffect(() => {
    const sid = getDemoSessionId();
    setSessionId(sid);
    load(sid);
  }, [load]);

  async function handleRestart() {
    const fresh = await resetDemoCase(sessionId);
    setDemoCase(fresh);
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#DFE5E8] bg-white p-6 text-center space-y-4">
          <p className="text-base font-bold text-[#B42318]">{error}</p>
          <button
            type="button"
            onClick={() => load(sessionId)}
            className="min-h-[44px] rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!demoCase) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#102A43] font-semibold">
          <Loader2 className="h-5 w-5 animate-spin text-[#A84B08]" />
          Loading Ramesh Kumar&apos;s interactive demonstration…
        </div>
      </div>
    );
  }

  return (
    <WorkerDashboard
      initialCase={demoCase}
      isDemo
      sessionId={sessionId}
      onRestartDemo={handleRestart}
    />
  );
}
