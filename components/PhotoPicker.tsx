"use client";

import { useEffect, useRef, useState } from "react";

export type SamplePack = {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  lines: string[];
  accentColor: string;
};

type PhotoPickerProps = {
  label?: string;
  helperText?: string;
  buttonText?: string;
  loading?: boolean;
  samples?: SamplePack[];
  onSelectSample?: (sampleId: string) => void;
  onCheck: (file: File) => void;
};

function generateSamplePackFile(sample: SamplePack): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const ctx = canvas.getContext("2d")!;

  // Background
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Card box
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 3;
  ctx.fillRect(36, 30, 568, 360);
  ctx.strokeRect(36, 30, 568, 360);

  // Top stripe
  ctx.fillStyle = sample.accentColor;
  ctx.fillRect(36, 30, 568, 68);

  // Header text
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(sample.title, 60, 72);

  // Subtitle
  ctx.fillStyle = "#475569";
  ctx.font = "600 16px sans-serif";
  ctx.fillText(sample.subtitle, 60, 130);

  // Divider
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 148);
  ctx.lineTo(580, 148);
  ctx.stroke();

  // Lines
  ctx.fillStyle = "#0F172A";
  ctx.font = "18px monospace";
  sample.lines.forEach((line, idx) => {
    ctx.fillText(line, 60, 188 + idx * 36);
  });

  // Footer stamp
  ctx.fillStyle = "#64748B";
  ctx.font = "italic 13px sans-serif";
  ctx.fillText("CheckAm Demo Sample Label", 60, 365);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        const f = new File([blob!], `${sample.id}.jpg`, { type: "image/jpeg" });
        resolve(f);
      },
      "image/jpeg",
      0.9
    );
  });
}

export default function PhotoPicker({
  label = "Take or upload a clear photo",
  helperText = "Make sure the text on the pack is sharp and well-lit.",
  buttonText = "Check now",
  loading = false,
  samples = [],
  onSelectSample,
  onCheck,
}: PhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError("Camera access was denied or unavailable. Use Upload Photo or a Demo Sample below.");
    }
  };

  const captureFromVideo = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], "camera-capture.jpg", { type: "image/jpeg" });
        setFile(capturedFile);
        setPreviewUrl(URL.createObjectURL(capturedFile));
        stopCamera();
      },
      "image/jpeg",
      0.85
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setActiveSampleId(null);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleUseSample = async (sample: SamplePack) => {
    stopCamera();
    setActiveSampleId(sample.id);
    onSelectSample?.(sample.id);
    const generated = await generateSamplePackFile(sample);
    setFile(generated);
    setPreviewUrl(URL.createObjectURL(generated));
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {cameraOpen ? (
        <div className="space-y-3">
          <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-4 border-2 border-dashed border-white/70 rounded-xl pointer-events-none" />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={stopCamera}
              className="flex-1 py-2.5 px-3 rounded-xl border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={captureFromVideo}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834]"
            >
              Snap Photo
            </button>
          </div>
        </div>
      ) : !previewUrl ? (
        <div className="space-y-2.5">
          <div
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            className="w-full border-2 border-dashed border-[#0E4F4A]/35 bg-[#E6F2F1]/40 hover:bg-[#E6F2F1]/70 rounded-xl p-5 flex flex-col items-center justify-center text-center transition cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-[#0E4F4A] text-white flex items-center justify-center mb-2.5 shadow-sm">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{label}</span>
            <span className="text-xs text-gray-500 mt-1">{helperText}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="py-2 px-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4 text-[#0E4F4A]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12V4m0 0L8 8m4-4l4 4" />
              </svg>
              Upload Image
            </button>
            <button
              type="button"
              onClick={startCamera}
              className="py-2 px-3 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4 text-[#0E4F4A]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Live Camera
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative rounded-xl overflow-hidden bg-gray-100 border border-gray-200 max-h-64 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Selected product pack"
              className="object-contain max-h-60 w-full"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setFile(null);
                setPreviewUrl(null);
                setActiveSampleId(null);
              }}
              className="py-2.5 px-3 rounded-xl border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => inputRef.current?.click()}
              className="py-2.5 px-3 rounded-xl border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Other photo
            </button>
            <button
              type="button"
              disabled={loading || !file}
              onClick={() => file && onCheck(file)}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#0E4F4A] text-white text-sm font-semibold hover:bg-[#093834] disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Checking...
                </>
              ) : (
                buttonText
              )}
            </button>
          </div>
        </div>
      )}

      {cameraError && (
        <p className="text-xs text-[#C2372F] bg-[#F9DAD7]/60 px-3 py-2 rounded-lg">
          {cameraError}
        </p>
      )}

      {samples.length > 0 && (
        <div className="pt-2 border-t border-gray-100">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
            Or try a built-in demo pack photo:
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={loading}
                onClick={() => handleUseSample(s)}
                className={`py-2 px-2.5 rounded-xl text-left text-xs border transition ${
                  activeSampleId === s.id
                    ? "bg-[#0E4F4A] text-white border-[#0E4F4A]"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                }`}
              >
                <div className="font-semibold truncate">{s.label}</div>
                <div
                  className={`text-[10px] truncate ${
                    activeSampleId === s.id ? "text-emerald-100" : "text-gray-400"
                  }`}
                >
                  {s.subtitle}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
