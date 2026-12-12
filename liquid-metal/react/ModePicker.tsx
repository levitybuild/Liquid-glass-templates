import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LiquidMetal } from "./LiquidMetal";
import { useLessMotion } from "./useMetal";

const modes = ["Auto", "Fast", "Deep"];

export function ModePicker({ playing }: { playing: boolean }) {
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const id = useId();
  const reduced = useLessMotion();
  const label = playing ? "Auto" : modes[selected];

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function choose(index: number) {
    setSelected(index);
    setOpen(false);
  }

  return (
    <div
      ref={container}
      className="relative z-10 flex"
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
        if (open && event.key === "Tab") choose(active);
        if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          setActive(event.key === "Home" ? 0 : modes.length - 1);
          setOpen(true);
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          const step = event.key === "ArrowDown" ? 1 : -1;
          setActive(((open ? active : selected) + modes.length + step) % modes.length);
          setOpen(true);
        }
        if (open && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          choose(active);
        }
      }}
    >
      <LiquidMetal
        finish="outline"
        role="combobox"
        tabIndex={playing ? -1 : 0}
        className="text-[14px] leading-[20px] font-normal"
        aria-label={`Mode: ${label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => { setActive(selected); setOpen(!open); }}
      >
        {label}
        <motion.svg
          aria-hidden="true" className="ml-[9.5px] mt-px size-[10px] text-[#969699]" viewBox="0 0 10 10"
          animate={{ rotate: open ? 180 : 0 }} transition={{ duration: reduced ? 0 : 0.14 }}
        >
          <path d="m1.4 3.25 3.6 3.5 3.6-3.5" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      </LiquidMetal>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id} role="listbox" aria-label="Mode"
            initial={{ opacity: 0, y: reduced ? 0 : -3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="absolute top-[48px] left-0 w-full rounded-[13px] bg-[#232324] p-[3px] text-[11.5px] text-[#eeeef1] shadow-[0_6px_16px_#0007,inset_0_0_0_0.7px_#ffffff16]"
          >
            {modes.map((mode, index) => (
              <div
                key={mode} id={`${id}-${index}`} role="option" aria-selected={selected === index}
                onMouseDown={(event) => event.preventDefault()}
                onPointerMove={() => { if (active !== index) setActive(index); }}
                onClick={() => choose(index)}
                className={`flex h-[20px] cursor-pointer items-center justify-between rounded-[10px] px-[10px] ${active === index ? "bg-white/10" : ""}`}
              >
                {mode}
                {index === selected && (
                  <svg viewBox="0 0 12 12" className="size-[10px]" aria-hidden="true">
                    <path d="m1.7 6.2 2.9 2.9 5.8-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
