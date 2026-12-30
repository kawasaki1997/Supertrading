"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Zap, BadgeDollarSign, Headphones, ArrowRight } from "lucide-react";
import { useT } from "@/components/i18n/LangProvider";

// DEMO B — dải đầu trang sáng, không video. Ảnh fruit từ Blox Fruits Wiki.
const W = "https://static.wikia.nocookie.net/roblox-blox-piece/images";
const fruits = [
  { src: `${W}/4/40/Dragon_%28West%29_Fruit.png/revision/latest?cb=20241222155217`, alt: "West Dragon", cls: "left-[4%] top-[8%] h-32 w-32 sm:h-40 sm:w-40", delay: 0 },
  { src: `${W}/6/65/Kitsune_Fruit.png/revision/latest?cb=20241223162956`, alt: "Kitsune", cls: "right-[6%] top-[4%] h-24 w-24 sm:h-28 sm:w-28", delay: 0.6 },
  { src: `${W}/2/2f/Magnet_Fruit.png/revision/latest?cb=20260905110645`, alt: "Magnet", cls: "right-[30%] bottom-[6%] h-20 w-20 sm:h-24 sm:w-24", delay: 1.2 },
  { src: `${W}/5/52/Requiem_Eagle_Fruit.png/revision/latest?cb=20250928001211`, alt: "Requiem Eagle", cls: "left-[30%] bottom-[2%] h-16 w-16 sm:h-20 sm:w-20", delay: 1.8 },
  { src: `${W}/0/02/Dough_Fruit.png/revision/latest?cb=20260806235727`, alt: "Dough", cls: "right-[2%] bottom-[16%] h-20 w-20 sm:h-24 sm:w-24", delay: 2.4 },
];

const trust = [
  { icon: BadgeDollarSign, key: "trust.bestPrice" },
  { icon: Zap, key: "trust.instant" },
  { icon: ShieldCheck, key: "trust.safe" },
  { icon: Headphones, key: "trust.support" },
];

export function Hero() {
  const t = useT();

  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#ffe9dc] via-[#fff4e6] to-[#ffe2c4] ring-1 ring-[#f6d3bd]">
      {/* Đốm màu nền */}
      <div className="absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-[#ffb08a]/45 blur-3xl" />
      <div className="absolute -bottom-28 -left-20 -z-10 h-80 w-80 rounded-full bg-[#ffd76e]/40 blur-3xl" />

      <div className="grid items-center gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1.1fr_1fr] md:py-12">
        {/* Chữ */}
        <div className="text-center md:text-left">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.25em] text-gold-600 ring-1 ring-[#f6d3bd]"
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--color-emerald-soft)" }} />
            {t("hero.badge")}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.6 }}
            className="mt-4 font-display text-4xl font-black leading-[0.95] tracking-[0.03em] text-gold-grad sm:text-5xl lg:text-6xl"
          >
            SUPER TRADING
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.6 }}
            className="mt-2 font-display text-lg font-bold tracking-wide text-parchment sm:text-xl"
          >
            Blox Fruits Accounts
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.6 }}
            className="mx-auto mt-3 max-w-md font-serif text-lg text-parchment-dim md:mx-0"
          >
            {t("hero.tagline")}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start"
          >
            <a
              href="#shop"
              className="group inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-b from-gold-300 to-gold-600 px-6 py-3 text-sm font-bold tracking-wide text-white shadow-[0_10px_24px_-10px_rgba(216,90,48,0.8)] transition-all duration-200 hover:-translate-y-0.5"
            >
              {t("common.buyNow")}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
            <a
              href="https://discord.gg/cgSzBwTer"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-parchment ring-1 ring-[#f3d6c1] transition-colors duration-200 hover:text-gold-600"
            >
              {t("hero.joinDiscord")}
            </a>
          </motion.div>
        </div>

        {/* Ảnh fruit bay nhẹ */}
        <div className="relative mx-auto h-56 w-full max-w-md sm:h-64">
          <div className="absolute inset-[12%] rounded-full bg-white/60 blur-2xl" />
          {fruits.map((f, i) => (
            <motion.img
              key={f.alt}
              src={f.src}
              alt={f.alt}
              referrerPolicy="no-referrer"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
              transition={{
                opacity: { delay: 0.2 + i * 0.1, duration: 0.5 },
                scale: { delay: 0.2 + i * 0.1, duration: 0.5 },
                y: { delay: f.delay, duration: 5, repeat: Infinity, ease: "easeInOut" },
              }}
              className={`absolute object-contain drop-shadow-[0_12px_18px_rgba(122,52,20,0.28)] ${f.cls}`}
            />
          ))}
        </div>
      </div>

      {/* Dải cam kết */}
      <div className="border-t border-[#f6d3bd] bg-white/70">
        <div className="mx-auto grid max-w-4xl grid-cols-2 sm:grid-cols-4">
          {trust.map((item) => (
            <div key={item.key} className="flex items-center justify-center gap-2 px-3 py-3.5">
              <item.icon className="h-4 w-4 shrink-0 text-gold-400" />
              <span className="text-xs font-semibold text-parchment-dim">{t(item.key)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
