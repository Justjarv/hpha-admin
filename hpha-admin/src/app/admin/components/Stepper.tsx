// admin/components/Stepper.tsx — 64x64 ± thumb-friendly stat input.
import { haptic } from '../state/adminStore';

export function Stepper({
  label, value, onChange, yellow = false, min = 0, max = 99,
}: {
  label: string; value: number; onChange: (v: number) => void;
  yellow?: boolean; min?: number; max?: number;
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  return (
    <div className="field">
      <label>{label}</label>
      <div className={`stepper ${yellow ? 'yellow' : ''}`}>
        <button
          aria-label={`Decrease ${label}`}
          onClick={() => { haptic('tap'); onChange(clamp(value - 1)); }}
        >−</button>
        <div className="val">{value}</div>
        <button
          aria-label={`Increase ${label}`}
          onClick={() => { haptic('tap'); onChange(clamp(value + 1)); }}
        >+</button>
      </div>
    </div>
  );
}
