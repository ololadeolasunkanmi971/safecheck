import type { Flag } from "@/lib/types";

type VerdictCardProps = {
  verdict: Flag;
  title: string;
  message: string;
};

const STYLES: Record<
  Flag,
  { bg: string; text: string; border: string; badgeBg: string; label: string; icon: JSX.Element }
> = {
  ok: {
    bg: "bg-[#DDF3E5]",
    text: "text-[#1B8A4B]",
    border: "border-[#1B8A4B]/30",
    badgeBg: "bg-[#1B8A4B]",
    label: "LOOKS GOOD",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  warn: {
    bg: "bg-[#FBEBC8]",
    text: "text-[#B7791F]",
    border: "border-[#B7791F]/30",
    badgeBg: "bg-[#B7791F]",
    label: "CHECK CAREFULLY",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
  },
  bad: {
    bg: "bg-[#F9DAD7]",
    text: "text-[#C2372F]",
    border: "border-[#C2372F]/30",
    badgeBg: "bg-[#C2372F]",
    label: "WARNING",
    icon: (
      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
  },
};

export default function VerdictCard({ verdict, title, message }: VerdictCardProps) {
  const s = STYLES[verdict];

  return (
    <div className={`rounded-2xl border p-4 ${s.bg} ${s.border}`}>
      <div className="flex items-start gap-3.5">
        <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${s.badgeBg}`}>
          {s.icon}
        </div>
        <div className="flex-1 min-w-0">
          <span className={`inline-block text-[10px] font-bold tracking-wider uppercase ${s.text}`}>
            {s.label}
          </span>
          <h3 className={`text-lg font-bold leading-snug ${s.text}`}>{title}</h3>
          <p className="text-sm text-gray-800 mt-1 leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
}
