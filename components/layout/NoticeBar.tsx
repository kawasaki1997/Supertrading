import { ShieldCheck } from "lucide-react";

// Dải thông báo chạy ngang trên cùng trang (tiếng Anh). Sửa nội dung ở MESSAGES.
const MESSAGES = [
  "2-DAY WARRANTY on Captcha & Face Lock — contact support and we'll fix or replace your account",
  "Warranty: Captcha / Face Lock issues are covered for 2 days after purchase",
];

function Track({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {[...MESSAGES, ...MESSAGES].map((m, i) => (
        <span key={i} className="inline-flex items-center gap-2 px-8 text-xs font-semibold tracking-wide">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          {m}
        </span>
      ))}
    </div>
  );
}

export function NoticeBar() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-gold-700 via-gold-600 to-gold-700 py-2 text-white">
      <div className="animate-marquee flex w-max hover:[animation-play-state:paused]">
        <Track />
        <Track hidden />
      </div>
    </div>
  );
}
