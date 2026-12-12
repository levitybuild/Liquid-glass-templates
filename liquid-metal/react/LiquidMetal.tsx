import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, type HTMLMotionProps } from "motion/react";
import { padding } from "./renderer";
import type { Finish } from "./shader";
import { useLessMotion, useMetal } from "./useMetal";
import "./effect.css";

type Props = Omit<HTMLMotionProps<"button">, "children"> & {
  finish: Finish;
  lead?: ReactNode;
  children: ReactNode;
};

export const LiquidMetal = forwardRef<HTMLButtonElement, Props>(function LiquidMetal(
  { finish, children, lead, className = "", ...props }, ref,
) {
  const reduced = useLessMotion();
  const hover = useSpring(0, { stiffness: 760, damping: 42, mass: 0.58 });
  const press = useMotionValue(0);
  const scale = useTransform(hover, [0, 1], [1, 1.02]);
  const sheen = useTransform(() => hover.get() * 0.16 + press.get() * 0.34);
  const compression = useTransform(press, [0, 1], [1, 0.4]);
  const canvas = useMetal(finish, hover, press, reduced);

  const push = () => animate(press, 1, { duration: 0.075, ease: "easeOut" });
  const release = () => {
    // A quick click still catches the light. A new gesture replaces this
    // envelope instead of waiting for the previous one to finish.
    const from = press.get();
    animate(press, [from, 1, 0], {
      times: [0, 0.04 + 0.22 * (1 - from), 1], duration: 0.25, ease: ["easeOut", "easeOut"],
    });
  };

  return (
    <motion.button
      type="button"
      ref={ref}
      className={`metal-button ${className}`}
      style={{ scale: reduced ? 1 : scale }}
      onHoverStart={() => hover.set(1)}
      onHoverEnd={() => hover.set(0)}
      onFocus={(event) => { if (event.target.matches(":focus-visible")) hover.set(1); }}
      onBlur={() => { hover.set(0); if (press.get()) release(); }}
      onTapStart={push}
      onTap={release}
      onTapCancel={release}
      onKeyDown={(event) => { if (event.code === "Space" && !event.repeat) push(); }}
      onKeyUp={(event) => { if (event.code === "Space") release(); }}
      {...props}
    >
      {lead}
      <span
        className={`metal-surface metal-${finish}`}
        style={{ "--pad": `${padding[finish]}px` } as CSSProperties}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <span className="metal-static" aria-hidden="true" />
        <span className="metal-ink">
          {children}
          {finish === "text" && <span className="metal-baseline" />}
        </span>
        <motion.span
          className="metal-sheen"
          aria-hidden="true"
          data-letters={finish === "text" && typeof children === "string" ? children : undefined}
          style={{ opacity: sheen, scaleY: reduced || finish === "text" ? 1 : compression }}
        />
      </span>
    </motion.button>
  );
});
