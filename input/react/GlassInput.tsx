import { useEffect, useRef, useState, type FormEvent } from "react";
import { attachGlassInput } from "./effect";
import "./effect.css";

export function GlassInput() {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassInput> | null>(null);
  const [val, setVal] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ctrl = attachGlassInput(el);
    ctrlRef.current = ctrl;
    return () => ctrl.destroy();
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!val.trim() || !val.includes("@")) {
      ctrlRef.current?.shake();
      return;
    }
    setSubscribed(true);
  };

  return (
    <div className="flex w-full justify-center p-5">
      <form onSubmit={handleSubmit} className="flex w-[360px] max-w-full flex-col gap-2.5">
        <label className="text-[13px] font-semibold text-neutral-900 dark:text-white">Email address</label>
        <div ref={hostRef} data-glass-input-host data-glass-host className="flex h-12 items-center rounded-full border border-black/10 bg-white/60 px-4 backdrop-blur-md dark:border-white/14 dark:bg-white/8">
          <svg className="mr-2.5 size-[18px] shrink-0 text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <input
            type="email"
            value={val}
            onChange={(e) => { setVal(e.target.value); setSubscribed(false); }}
            placeholder="you@example.com"
            className="flex-1 border-0 bg-transparent text-sm text-neutral-900 outline-none placeholder:text-neutral-400 dark:text-white"
            required
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-xs text-emerald-600 dark:text-emerald-400">{subscribed ? "Subscribed successfully!" : ""}</span>
          <button type="submit" className="h-10 cursor-pointer rounded-full bg-[#0a6cff] px-5 text-[13px] font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF]">
            {subscribed ? "Subscribed" : "Subscribe"}
          </button>
        </div>
      </form>
    </div>
  );
}
export default GlassInput;