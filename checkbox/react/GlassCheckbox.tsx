import { useEffect, useId, useRef, useState } from 'react';
import { attachGlassCheckbox } from './effect';
import './effect.css';

export interface GlassCheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  color?: string;
  shape?: 'rounded' | 'circle';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

export function GlassCheckboxControl({
  checked,
  defaultChecked = false,
  onChange,
  label = 'Remember this device',
  description,
  color,
  shape = 'rounded',
  size = 'md',
  disabled = false,
}: GlassCheckboxProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultChecked);
  const isOn = checked !== undefined ? checked : inner;
  const btnRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<ReturnType<typeof attachGlassCheckbox> | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    if (!btn || !canvas) return;
    const ctrl = attachGlassCheckbox(btn, canvas, {
      checked: isOn,
      shape,
      size,
      color,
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
  }, [shape, size, color]);

  useEffect(() => {
    ctrlRef.current?.setChecked(isOn);
  }, [isOn]);

  return (
    <div className="inline-flex items-start gap-3">
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="checkbox"
        aria-checked={isOn}
        disabled={disabled}
        className="relative shrink-0 cursor-pointer border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3291FF] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" />
      </button>
      {label && (
        <label htmlFor={id} className="flex min-h-[22px] cursor-pointer flex-col justify-center select-none">
          <span className="text-[13px] leading-5 font-medium text-neutral-900 dark:text-white">{label}</span>
          {description && <span className="text-[12px] text-neutral-500">{description}</span>}
        </label>
      )}
    </div>
  );
}

export function GlassCheckbox() {
  const [remember, setRemember] = useState(true);
  const [circle, setCircle] = useState(false);

  return (
    <div className="flex flex-col gap-4.5 p-5">
      <GlassCheckboxControl
        label="Remember this device"
        checked={remember}
        onChange={setRemember}
      />
      <GlassCheckboxControl
        label="Circle"
        shape="circle"
        checked={circle}
        onChange={setCircle}
      />
    </div>
  );
}

export default GlassCheckbox;
