"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { EvidenceSourceType, LanguageCode } from "@/types/audit";
import { submitAudioEvidence, submitTextEvidence } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";

interface Props {
  caseId: string;
  sessionId?: string;
  defaultLanguage: LanguageCode;
  submittedBy: string;
  onUpdated: (updated: Awaited<ReturnType<typeof submitTextEvidence>>) => void;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
}

type RecState = "idle" | "listening" | "paused" | "recorded" | "processing" | "review" | "error";

export function VoiceRecorderPanel({
  caseId,
  sessionId,
  defaultLanguage,
  submittedBy,
  onUpdated,
  onToast,
}: Props) {
  const { t } = useLanguage();
  const [state, setState] = useState<RecState>("idle");
  const [sourceType, setSourceType] = useState<EvidenceSourceType>("worker_voice");
  const [language, setLanguage] = useState<LanguageCode>(defaultLanguage);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLanguage(defaultLanguage);
  }, [defaultLanguage]);

  useEffect(() => {
    return () => {
      cleanupStream();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  function cleanupStream() {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
  }

  function drawWaveform() {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      analyser.getByteTimeDomainData(dataArray);
      ctx.fillStyle = "#FAF8F3";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#102A43";
      ctx.beginPath();
      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      animRef.current = requestAnimationFrame(render);
    };
    render();
  }

  async function startRecording() {
    setErrorMsg(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrorMsg("Microphone recording is not supported in this browser. You can upload an audio file instead.");
      setState("error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        cleanupStream();
        setState("recorded");
      };

      recorder.start(250);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setState("listening");
      setTimeout(drawWaveform, 60);
    } catch {
      setErrorMsg("Microphone permission was denied. Please allow microphone access in your browser or upload an audio file.");
      setState("error");
    }
  }

  function pauseRecording() {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      setState("paused");
    }
  }

  function resumeRecording() {
    if (mediaRecorderRef.current?.state === "paused") {
      mediaRecorderRef.current.resume();
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      setState("listening");
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }

  function resetRecording() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl(null);
    setTranscript("");
    setErrorMsg(null);
    setSeconds(0);
    setState("idle");
  }

  async function processAudio(blobToSend: Blob, filename: string) {
    setState("processing");
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", blobToSend, filename);
      fd.append("source_type", sourceType);
      fd.append(
        "title",
        sourceType === "contractor_voice" ? "Contractor Voice Note" : "Worker Voice Recording"
      );
      fd.append("submitted_by", submittedBy);
      fd.append("language", language);

      const updated = await submitAudioEvidence(caseId, fd, sessionId);
      const latest = updated.evidence_items[updated.evidence_items.length - 1];
      setTranscript(latest?.raw_transcript_or_ocr ?? "");
      onUpdated(updated);
      setState("review");
      onToast("success", "Audio processed. Please review what we understood.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not understand audio. Please try again."
      );
      setState("error");
    }
  }

  async function handleConfirmCorrection() {
    if (!transcript.trim()) return;
    setState("processing");
    try {
      const updated = await submitTextEvidence(
        caseId,
        {
          source_type: sourceType,
          title: "Confirmed Voice Note",
          submitted_by: submittedBy,
          language,
          raw_text: transcript.trim(),
          audio_timestamp_or_region: "Worker-reviewed transcript",
        },
        sessionId
      );
      onUpdated(updated);
      onToast("success", "Confirmed voice details added to your ledger.");
      resetRecording();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save transcript.");
      setState("error");
    }
  }

  return (
    <div className="rounded-2xl border border-[#DFE5E8] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#102A43]">{t.dashboard.voiceHeading}</h3>
          <p className="text-sm text-[#526574]">
            {t.onboarding.voiceExample}
          </p>
        </div>

        <select
          aria-label="Who is speaking"
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value as EvidenceSourceType)}
          className="min-h-[44px] rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] px-3 text-sm font-semibold text-[#142B3C]"
        >
          <option value="worker_voice">My voice recording</option>
          <option value="contractor_voice">Contractor&apos;s voice note</option>
        </select>
      </div>

      {/* Microphone permission explanation */}
      {state === "idle" && (
        <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={startRecording}
              aria-label="Start voice recording"
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#F59E32] text-[#081F33] hover:bg-[#e58e22] transition-colors cursor-pointer"
            >
              <Mic className="h-7 w-7" />
            </button>
            <div>
              <p className="text-base font-bold text-[#102A43]">Tap to start speaking</p>
              <p className="text-xs text-[#526574]">
                Your browser will ask for microphone permission only while recording.
              </p>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/wav,audio/mpeg,audio/mp4,audio/webm,.wav,.mp3,.m4a,.webm"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processAudio(file, file.name);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] hover:bg-[#FAF8F3] cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Upload existing audio
            </button>
          </div>
        </div>
      )}

      {/* Listening / Paused Waveform */}
      {(state === "listening" || state === "paused") && (
        <div className="rounded-xl border border-[#F59E32] bg-[#FAF8F3] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#A84B08]">
              <span className={`h-2.5 w-2.5 rounded-full ${state === "listening" ? "bg-[#B42318] animate-pulse" : "bg-[#526574]"}`} />
              {state === "listening" ? "Listening…" : "Paused"} ({seconds}s)
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={600}
            height={72}
            className="w-full h-[72px] rounded-lg border border-[#DFE5E8] bg-[#FAF8F3]"
          />

          <div className="flex flex-wrap gap-2.5">
            {state === "listening" ? (
              <button
                type="button"
                onClick={pauseRecording}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                <Pause className="h-4 w-4" /> Pause
              </button>
            ) : (
              <button
                type="button"
                onClick={resumeRecording}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] cursor-pointer"
              >
                <Play className="h-4 w-4" /> Resume
              </button>
            )}
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#102A43] px-5 text-sm font-bold text-white cursor-pointer"
            >
              <Square className="h-4 w-4" /> Stop recording
            </button>
          </div>
        </div>
      )}

      {/* Recorded Playback */}
      {state === "recorded" && audioUrl && audioBlob && (
        <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-4 space-y-4">
          <p className="text-sm font-bold text-[#102A43]">Recording ready ({seconds}s)</p>
          <audio controls src={audioUrl} className="w-full" />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => processAudio(audioBlob, "recording.webm")}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#F59E32] px-5 text-sm font-bold text-[#081F33] cursor-pointer"
            >
              <Check className="h-4 w-4" /> Transcribe &amp; extract details
            </button>
            <button
              type="button"
              onClick={resetRecording}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#B42318] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" /> Delete &amp; record again
            </button>
          </div>
        </div>
      )}

      {/* Processing */}
      {state === "processing" && (
        <div className="rounded-xl border border-[#DFE5E8] bg-[#FAF8F3] p-5 flex items-center gap-3 text-sm font-semibold text-[#102A43]">
          <Loader2 className="h-5 w-5 animate-spin text-[#A84B08]" />
          Processing your voice recording…
        </div>
      )}

      {/* Review & Confirm */}
      {state === "review" && (
        <div className="rounded-xl border border-[#087A55]/30 bg-[#E8F7EF] p-4 space-y-3">
          <p className="text-sm font-bold text-[#087A55]">
            Please review what we understood
          </p>
          <textarea
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            aria-label="Review and edit transcript"
            className="w-full rounded-xl border border-[#DFE5E8] bg-white p-3 text-base text-[#142B3C]"
          />
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleConfirmCorrection}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#087A55] px-5 text-sm font-bold text-white cursor-pointer"
            >
              <Check className="h-4 w-4" /> Confirm &amp; save correction
            </button>
            <button
              type="button"
              onClick={resetRecording}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#DFE5E8] bg-white px-4 text-sm font-semibold text-[#102A43] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {state === "error" && (
        <div className="rounded-xl border border-[#B42318]/30 bg-[#FEF2F2] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-sm text-[#B42318]">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>{errorMsg || "Could not understand. Please try again."}</span>
          </div>
          <button
            type="button"
            onClick={resetRecording}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#B42318]/30 bg-white px-4 text-sm font-semibold text-[#B42318] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> Try again
          </button>
        </div>
      )}
    </div>
  );
}
