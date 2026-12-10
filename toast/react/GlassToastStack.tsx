import { useEffect, useRef, useState } from "react";
import { attachGlassToast } from "./effect";
import "./effect.css";

const TITLES = [
  { title: "Event created", desc: "Friday, June 12 at 10:00" },
  { title: "Message sent", desc: "To the whole design team" },
  { title: "Hollis joined the board", desc: "They can edit the launch plan" },
  { title: "Invoice sent", desc: "Inès Moreau · $240.00" },
];

export function GlassToastStack() {
  const [toasts, setToasts] = useState([{ id: 1, title: "Event created", desc: "Friday, June 12 at 10:00" }]);
  const countRef = useRef(1);

  const addToast = () => {
    const item = TITLES[countRef.current++ % TITLES.length];
    setToasts((prev) => [{ id: Date.now(), ...item }, ...prev.slice(0, 3)]);
  };

  const removeToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="flex flex-col items-center gap-5 p-6">
      <button
        type="button"
        onClick={addToast}
        className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-black/10 bg-white/70 px-6 text-[15px] font-semibold text-neutral-900 shadow-sm backdrop-blur-md outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] dark:border-white/14 dark:bg-white/10 dark:text-white"
      >
        <svg className="size-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        <span>Notify</span>
      </button>

      <div className="flex w-[340px] max-w-full flex-col gap-3">
        {toasts.map((t) => (
          <GlassToastItem key={t.id} title={t.title} desc={t.desc} onDismiss={() => removeToast(t.id)} />
        ))}
      </div>
    </div>
  );
}

function GlassToastItem({ title, desc, onDismiss }: { title: string; desc: string; onDismiss: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handle = attachGlassToast(el);
    return () => handle.destroy();
  }, []);

  return (
    <div
      ref={ref}
      data-glass-toast
      data-glass-host
      className="flex items-center justify-between rounded-2xl border border-black/8 bg-white/65 p-4 shadow-md backdrop-blur-md dark:border-white/12 dark:bg-neutral-900/70"
    >
      <div>
        <h4 className="text-sm font-semibold text-neutral-900 dark:text-white">{title}</h4>
        <p className="text-xs text-neutral-500">{desc}</p>
      </div>
      <button type="button" onClick={onDismiss} className="cursor-pointer text-xs font-semibold text-[#0a6cff]">
        Dismiss
      </button>
    </div>
  );
}

export default GlassToastStack;