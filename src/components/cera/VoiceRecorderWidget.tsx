"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Pause, Play, Square, Volume2 } from "lucide-react";
import { CeraSignatureEmblem } from "@/components/brand/CeraIcons";
import { OrangeButton, OutlineButton, StatusBadge } from "@/components/ui/Primitives";

export interface TranscriptLine {
  time: string;
  text: string;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: Event & { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function VoiceRecorderWidget({
  title = "Talking to CERA",
  subtitle = "Speak naturally in English, Hindi, or Hinglish about your goals or business.",
  onTranscriptChange,
  onFinished,
}: {
  title?: string;
  subtitle?: string;
  onTranscriptChange?: (fullText: string) => void;
  onFinished?: (fullText: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [interimText, setInterimText] = useState("");
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  function formatDuration(totalSec: number) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function combinedText(nextLines: TranscriptLine[], interim = "") {
    return [...nextLines.map((l) => l.text), interim].filter(Boolean).join(" ").trim();
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  async function transcribeAudioViaGemini(blob: Blob) {
    setGeminiLoading(true);
    setStatusNote("Processing audio with Gemini AI...");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const s = String(reader.result || "");
          resolve(s.includes(",") ? s.split(",")[1] : s);
        };
        reader.onerror = () => reject(new Error("Audio read failed"));
        reader.readAsDataURL(blob);
      });
      const res = await fetch("/api/v1/cera/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "transcribe_audio",
          audioBase64: base64,
          mimeType: blob.type || "audio/webm",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.result?.transcript) {
        const nextLine: TranscriptLine = {
          time: formatDuration(secondsRef.current),
          text: json.result.transcript,
        };
        setLines((prev) => {
          const updated = [...prev, nextLine];
          const text = combinedText(updated);
          onTranscriptChange?.(text);
          onFinished?.(text);
          return updated;
        });
        setStatusNote("Transcribed cleanly with Gemini");
      } else {
        setStatusNote(json.error || "Saved audio — type any extra notes below.");
      }
    } catch {
      setStatusNote("Could not transcribe audio clip — you can still type below.");
    } finally {
      setGeminiLoading(false);
    }
  }

  async function startVoice() {
    setStatusNote(null);
    setPaused(false);
    setSeconds(0);
    secondsRef.current = 0;

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      secondsRef.current += 1;
      setSeconds(secondsRef.current);
    }, 1000);

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (SpeechCtor) {
      try {
        const rec = new SpeechCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-IN";
        rec.onresult = (event) => {
          let interim = "";
          const added: TranscriptLine[] = [];
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const txt = event.results[i][0]?.transcript?.trim() || "";
            if (!txt) continue;
            if (event.results[i].isFinal) {
              added.push({ time: formatDuration(secondsRef.current), text: txt });
            } else {
              interim += `${txt} `;
            }
          }
          setInterimText(interim.trim());
          if (added.length > 0) {
            setLines((prev) => {
              const next = [...prev, ...added];
              onTranscriptChange?.(combinedText(next, interim.trim()));
              return next;
            });
          }
        };
        rec.onerror = () => {
          setStatusNote("Browser speech mic fallback active — speak clearly or upload audio.");
        };
        rec.onend = () => {
          setInterimText("");
        };
        rec.start();
        recognitionRef.current = rec;
        setRecording(true);
        setStatusNote("Live English / Hindi / Hinglish speech active");
        return;
      } catch {
        // Fall through to MediaRecorder
      }
    }

    // Fallback: record audio clip & send to Gemini
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size > 500) {
          transcribeAudioViaGemini(blob);
        }
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
      setStatusNote("Recording voice clip for Gemini transcription...");
    } catch {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecording(false);
      setStatusNote("Microphone permission denied — please type or upload audio.");
    }
  }

  function stopVoice() {
    if (timerRef.current) clearInterval(timerRef.current);
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    mediaRecorderRef.current = null;
    setRecording(false);
    setPaused(false);
    setInterimText("");
    const text = combinedText(lines);
    if (text) {
      onFinished?.(text);
    }
  }

  function togglePause() {
    if (!recording) return;
    if (paused) {
      setPaused(false);
      recognitionRef.current?.start();
    } else {
      setPaused(true);
      recognitionRef.current?.stop();
    }
  }

  async function handleAudioFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await transcribeAudioViaGemini(file);
  }

  return (
    <div className="rounded-2xl border border-[#FF6B00]/40 bg-gradient-to-b from-[#17120E] via-[#0F1219] to-[#0B0D12] p-4 sm:p-5 space-y-4">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF8C24]">
          <Volume2 className="w-3.5 h-3.5" />
          <span>{title}</span>
        </div>
        <p className="text-xs text-zinc-300 max-w-md mx-auto">{subtitle}</p>
      </div>

      {/* Glowing Infinity Voice Orb */}
      <div className="flex flex-col items-center justify-center py-2 gap-3 relative">
        <div
          className={`w-24 h-24 rounded-full flex items-center justify-center border-2 transition-all ${
            recording && !paused
              ? "border-[#FF6B00] bg-[#FF6B00]/15 shadow-[0_0_38px_rgba(255,107,0,0.55)] animate-pulse"
              : "border-[#FF6B00]/45 bg-[#141720] shadow-[0_0_18px_rgba(255,107,0,0.22)]"
          }`}
        >
          <CeraSignatureEmblem size={52} glow={recording} />
        </div>

        {/* Animated Waveform Bars */}
        <div className="flex items-center gap-1 h-5">
          {[10, 18, 12, 22, 16, 24, 14, 20, 11, 17, 13, 19].map((h, idx) => (
            <span
              key={idx}
              style={{
                height: recording && !paused ? `${h}px` : "5px",
                transitionDelay: `${idx * 35}ms`,
              }}
              className={`w-1 rounded-full transition-all duration-200 ${
                recording && !paused ? "bg-[#FF6B00]" : "bg-zinc-700"
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-mono font-semibold text-zinc-300 tabular-nums">
            {formatDuration(seconds)}
          </span>
        </div>
      </div>

      {/* Controls: Pause | Mic Start | Stop */}
      <div className="flex items-center justify-center gap-3">
        {recording ? (
          <>
            <OutlineButton onClick={togglePause} className="px-3.5 py-2 text-xs">
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {paused ? "Resume" : "Pause"}
            </OutlineButton>
            <OrangeButton onClick={stopVoice} className="px-4 py-2 text-xs">
              <Square className="w-3.5 h-3.5" /> Stop &amp; Capture
            </OrangeButton>
          </>
        ) : (
          <OrangeButton
            loading={geminiLoading}
            onClick={startVoice}
            className="px-5 py-2.5 text-xs"
          >
            <Mic className="w-4 h-4" /> Start Speaking to CERA
          </OrangeButton>
        )}

        <label className="rounded-full border border-[var(--cera-border)] bg-[var(--cera-surface)] hover:border-[#FF6B00]/60 px-3 py-2 text-[11px] font-semibold text-[var(--cera-text-muted)] cursor-pointer">
          Upload Audio
          <input
            type="file"
            accept="audio/*"
            onChange={handleAudioFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {statusNote && (
        <div className="flex justify-center">
          <StatusBadge
            label={statusNote}
            tone={geminiLoading ? "amber" : recording ? "orange" : "neutral"}
          />
        </div>
      )}

      {/* Live Timestamped Transcript Box */}
      {(lines.length > 0 || interimText || geminiLoading) && (
        <div className="rounded-xl border border-[var(--cera-border)] bg-black/50 p-3 space-y-1.5 max-h-40 overflow-y-auto text-xs">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#FF8C24] font-bold">
            <span>Live Transcript</span>
            {geminiLoading && <Loader2 className="w-3 h-3 animate-spin" />}
          </div>
          {lines.map((line, i) => (
            <div key={i} className="flex items-start gap-2.5">
              <span className="text-[10px] font-mono text-zinc-500 mt-0.5 shrink-0">
                {line.time}
              </span>
              <p className="text-zinc-100 leading-relaxed">{line.text}</p>
            </div>
          ))}
          {interimText && (
            <p className="text-zinc-400 italic pl-10">{interimText}...</p>
          )}
        </div>
      )}
    </div>
  );
}
