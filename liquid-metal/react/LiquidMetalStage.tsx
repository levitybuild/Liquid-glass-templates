import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { LiquidMetal } from "./LiquidMetal";
import { MetalLighting, useLessMotion } from "./useMetal";
import { ModePicker } from "./ModePicker";
import { magnification, useSequence } from "./sequence";

export function LiquidMetalStage({ embedded = false }: { embedded?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const { width, height } = dimensions;
  const { playing, shot, light, zoom, x, y, toggle } = useSequence(width, height);
  const reduced = useLessMotion();

  useLayoutEffect(() => {
    const updateSize = () => {
      if (embedded && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({
          width: Math.max(320, Math.round(rect.width)),
          height: Math.max(380, Math.round(rect.height)),
        });
      } else {
        setDimensions({
          width: window.innerWidth,
          height: window.innerHeight,
        });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [embedded]);

  const scale = playing ? zoom : Math.min(width / 224, height / 375, 2.35);
  const place = (scene: number, row: number, cx: number, cy: number) => ({
    display: !playing || shot % 3 === scene ? "flex" : "none",
    top: playing ? (cy - 640) / magnification : row,
    left: playing ? (cx - 850) / magnification : 0,
  });

  return (
    <div
      ref={containerRef}
      aria-label="Liquid metal controls"
      className={`relative flex items-center justify-center overflow-hidden bg-[#0e0e0f] text-[#eeeef1] select-none ${
        embedded ? "w-full h-full min-h-[500px] rounded-2xl" : "fixed inset-0"
      } ${playing && !reduced ? "cursor-none" : ""}`}
      onClick={playing ? toggle : undefined}
    >
      <MetalLighting.Provider value={light}>
        <div
          className={`relative size-0 ${playing ? "pointer-events-none" : ""}`}
          style={{ transform: `scale(${scale})` }}
          aria-hidden={playing}
        >
          {/* Main Controls Row: Mode Picker + Send Ring */}
          <div
            className="absolute z-10 -translate-1/2 items-center gap-[14px]"
            style={place(0, -88, (shot === 3 ? 1014 : 813) - 49 * magnification, 684)}
          >
            <div
              aria-hidden="true"
              className={`absolute rounded-[23px] bg-[#181818] ${
                playing ? "-right-[19px] -bottom-[19px] h-[129px] w-[400px]" : "-inset-[19px]"
              }`}
            />
            {shot === 3 && width < height * 1.5 && (
              <div
                aria-hidden="true"
                className="absolute -left-[98px] h-[43px] w-[84px] rounded-full border border-[#292929] bg-[#212121]"
              />
            )}
            <ModePicker playing={playing} />
            <LiquidMetal finish="ring" className="relative" aria-label="Send" tabIndex={playing ? -1 : 0}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path
                  d="M8 13.65V2.35M2.4 7.95 8 2.35l5.6 5.6"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </LiquidMetal>
          </div>

          {/* Badge: Live Mode */}
          <div className="absolute -translate-1/2" style={place(1, 18, 605, 647)}>
            <LiquidMetal
              finish="badge"
              lead="Live mode"
              aria-label="Live mode, New"
              tabIndex={playing ? -1 : 0}
              className="h-[41px] gap-[12px] text-[20px] tracking-[-0.01em] text-[#99999b]"
            >
              New
            </LiquidMetal>
          </div>

          {/* Typography: Plan Pro */}
          <div className="absolute -translate-1/2" style={place(2, 97, 769, 615)}>
            <LiquidMetal
              finish="text"
              lead="Plan"
              aria-label="Plan Pro"
              tabIndex={playing ? -1 : 0}
              className="gap-[8px] text-[29px] leading-[36px] font-[510] tracking-[-0.013em] text-[#646465]"
            >
              Pro
            </LiquidMetal>
          </div>

          {/* Animated cursor for playback */}
          {playing && !reduced && (
            <motion.svg
              style={{ x, y }}
              aria-hidden="true"
              viewBox="0 0 66 102"
              className="pointer-events-none absolute top-0 left-0 z-20 h-[14.9px] w-[9.65px] overflow-visible drop-shadow-[0_0.4px_0.6px_#0009]"
            >
              <defs>
                <linearGradient id="pointer-shine-stage" x1="10%" y1="0" x2="50%" y2="88%">
                  <stop stopColor="white" />
                  <stop offset=".54" stopColor="#949ab0" />
                  <stop offset=".9" stopColor="#111116" />
                </linearGradient>
              </defs>
              <path d="M4 8v70l16-15 14 33 16-7-14-32h22Z" fill="url(#pointer-shine-stage)" stroke="white" strokeWidth="6.5" />
            </motion.svg>
          )}
        </div>
      </MetalLighting.Provider>

      {/* Cinematic Demo Trigger */}
      <motion.button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
        whileTap={reduced ? undefined : { scale: 0.97 }}
        className={`absolute bottom-[max(24px,env(safe-area-inset-bottom))] inline-flex h-11 items-center gap-2.5 rounded-lg px-4 text-[13px] font-medium text-[#babac3] transition-opacity focus-visible:opacity-100 focus-visible:outline-1 focus-visible:outline-[#aecbff] ${
          playing && !reduced ? "cursor-none opacity-25" : "cursor-pointer opacity-70 hover:opacity-100"
        }`}
      >
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
          {playing ? (
            <rect x="1.5" y="1.5" width="9" height="9" rx="2" />
          ) : (
            <path d="M2 1.9a.92.92 0 0 1 1.38-.81l7.02 4.1a.94.94 0 0 1 0 1.62l-7.02 4.1A.92.92 0 0 1 2 10.1Z" />
          )}
        </svg>
        {playing ? "Stop demo" : "Play demo"}
      </motion.button>
    </div>
  );
}

export default LiquidMetalStage;
