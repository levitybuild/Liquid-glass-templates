import { useEffect, useId, useRef, useState } from 'react';
import { attachGlassSwitch } from './effect';
import './effect.css';

export interface GlassSwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

export function GlassSwitchControl({
  checked,
  defaultChecked = false,
  onChange,
  label = 'Notifications',
  description = 'Banners and sounds',
  color,
  size = 'md',
  disabled = false,
}: GlassSwitchProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultChecked);
  const isOn = checked !== undefined ? checked : inner;
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassSwitch> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    if (!btn || !canvas) return;
    const ctrl = attachGlassSwitch(btn, canvas, {
      checked: isOn,
      size,
      color,
      disabled,
      onChange: (next: boolean) => {
        if (checked === undefined) setInner(next);
        onChangeRef.current?.(next);
      },
    });
    ctrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, [size, color, disabled]);

  useEffect(() => {
    ctrlRef.current?.setChecked(isOn);
  }, [isOn]);

  return (
    <div className="inline-flex items-center gap-3.5">
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="switch"
        aria-checked={isOn}
        disabled={disabled}
        className="relative shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3291FF] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" />
      </button>
      {label && (
        <label htmlFor={id} className="flex cursor-pointer flex-col select-none">
          <span className="text-[13px] leading-5 font-medium text-neutral-900 dark:text-white">{label}</span>
          {description && <span className="text-[12px] text-neutral-500">{description}</span>}
        </label>
      )}
    </div>
  );
}

export function GlassSwitch() {
  const [notif, setNotif] = useState(true);
  const [focus, setFocus] = useState(false);

  return (
    <div className="flex flex-col gap-5 p-5">
      <GlassSwitchControl
        label="Notifications"
        description="Banners and sounds"
        checked={notif}
        onChange={setNotif}
      />
      <GlassSwitchControl
        label="Focus Mode"
        description="Silence alerts while working"
        size="lg"
        color="#30d158"
        checked={focus}
        onChange={setFocus}
      />
    </div>
  );
}

export default GlassSwitch;
