import { ChevronDown, ChevronUp } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { buildColorKey, type Hsv, hexToHsv, hslToHex, hsvToHex, isHexColor, parseColorKey, resolveColor } from '@/lib/colorPalette';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  secondaryLabel?: string;
  secondaryValue?: string;
  onSecondaryChange?: (color: string) => void;
}

function HexRgbInputs({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const current = resolveColor(value)?.bg ?? '';
  const [hexDraft, setHexDraft] = useState(current);
  const [rgbDraft, setRgbDraft] = useState<string[]>(['', '', '']);

  useEffect(() => {
    setHexDraft(current);
    setRgbDraft(
      isHexColor(current)
        ? [parseInt(current.slice(1, 3), 16), parseInt(current.slice(3, 5), 16), parseInt(current.slice(5, 7), 16)].map(String)
        : ['', '', ''],
    );
  }, [current]);

  const commitHex = (raw: string) => {
    setHexDraft(raw);
    const m = /^#?([0-9a-fA-F]{6})$/.exec(raw.trim());
    if (m) onChange(`#${m[1].toUpperCase()}`);
  };

  const commitChannel = (idx: number, raw: string) => {
    const next = [...rgbDraft];
    next[idx] = raw;
    setRgbDraft(next);
    const nums = next.map((s) => Number.parseInt(s, 10));
    if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return;
    onChange(`#${nums.map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`);
  };

  const inputClass = 'h-8 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-transparent px-2 text-[15px]';

  return (
    <div className="flex flex-wrap items-center gap-2 px-2 text-[13px]">
      <label className="flex items-center gap-1">
        Hex
        <input
          type="text"
          value={hexDraft}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => commitHex(e.target.value)}
          className={cn(inputClass, 'w-24 font-mono')}
        />
      </label>
      {(['R', 'G', 'B'] as const).map((ch, i) => (
        <label key={ch} className="flex items-center gap-1">
          {ch}
          <input
            type="number"
            min={0}
            max={255}
            value={rgbDraft[i]}
            onChange={(e) => commitChannel(i, e.target.value)}
            className={cn(inputClass, 'w-16')}
          />
        </label>
      ))}
    </div>
  );
}

function QuickColorButtons({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const isNeutral = parseColorKey(value)?.hue === 'neutral';
  const ring = 'ring-2 ring-[var(--accent)]';
  return (
    <div className="flex gap-2 p-2">
      <button
        type="button"
        onClick={() => onChange('')}
        title="None"
        className={cn('h-7 w-7 rounded-full transition-colors', !value ? ring : 'hover:opacity-80')}
        style={{ background: 'conic-gradient(from 0deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
      />
      <button
        type="button"
        onClick={() => onChange('black')}
        title="Black"
        className={cn('h-7 w-7 rounded-full transition-colors', value === 'black' ? ring : 'hover:opacity-80')}
        style={{ backgroundColor: '#1C1C1E' }}
      />
      <button
        type="button"
        onClick={() => onChange('white')}
        title="White"
        className={cn('h-7 w-7 rounded-full border border-[var(--border-subtle)] transition-colors', value === 'white' ? ring : 'hover:opacity-80')}
        style={{ backgroundColor: '#F2F2F7' }}
      />
      <button
        type="button"
        onClick={() => onChange(buildColorKey('neutral', 2))}
        title="Gray"
        className={cn('h-7 w-7 rounded-full transition-colors', isNeutral ? ring : 'hover:opacity-80')}
        style={{ backgroundColor: hslToHex(0, 0, 52) }}
      />
    </div>
  );
}

function useDragArea(onMove: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const update = (e: ReactPointerEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.max(0, Math.min((e.clientX - rect.left) / rect.width, 1));
    const y = Math.max(0, Math.min((e.clientY - rect.top) / rect.height, 1));
    onMove(x, y);
  };
  return {
    ref,
    handlers: {
      onPointerDown: (e: ReactPointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      },
      onPointerMove: (e: ReactPointerEvent) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
      },
    },
  };
}

export function ColorSquarePicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const current = resolveColor(value)?.bg ?? '';
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(current || '#FF0000'));

  useEffect(() => {
    if (!current) return;
    setHsv((prev) => (hsvToHex(prev.h, prev.s, prev.v) === current ? prev : hexToHsv(current)));
  }, [current]);

  const emit = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next.h, next.s, next.v));
  };

  const square = useDragArea((x, y) => emit({ ...hsv, s: x, v: 1 - y }));
  const hueBar = useDragArea((x) => emit({ ...hsv, h: x * 360 }));
  const hueColor = `hsl(${hsv.h}, 100%, 50%)`;

  return (
    <div className="space-y-2.5">
      <QuickColorButtons value={value} onChange={onChange} />

      <div
        ref={square.ref}
        {...square.handlers}
        className="relative h-40 rounded-[var(--radius-sm)] cursor-crosshair touch-none"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})` }}
      >
        {current && (
          <div
            className="absolute h-5 w-5 rounded-full border-2 border-white pointer-events-none"
            style={{
              left: `${hsv.s * 100}%`,
              top: `${(1 - hsv.v) * 100}%`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: current,
            }}
          />
        )}
      </div>

      <div
        ref={hueBar.ref}
        {...hueBar.handlers}
        className="relative h-7 rounded-[var(--radius-sm)] cursor-pointer touch-none"
        style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
      >
        {current && (
          <div
            className="absolute top-1/2 h-5 w-5 rounded-full border-2 border-white pointer-events-none"
            style={{
              left: `${(hsv.h / 360) * 100}%`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: hueColor,
            }}
          />
        )}
      </div>

      <HexRgbInputs value={value} onChange={onChange} />
    </div>
  );
}

function ColorDot({ colorKey }: { colorKey: string }) {
  const preset = resolveColor(colorKey);
  if (preset) {
    return <span className="h-4 w-4 rounded-full shrink-0" style={{ backgroundColor: preset.bgCss }} />;
  }
  return (
    <span
      className="h-4 w-4 rounded-full shrink-0"
      style={{ background: 'conic-gradient(from 0deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
    />
  );
}

export function ColorPicker({ value, onChange, secondaryLabel, secondaryValue, onSecondaryChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const preset = resolveColor(value);
  const hasSecondary = !!(secondaryLabel && onSecondaryChange);
  const secondaryPreset = hasSecondary ? resolveColor(secondaryValue ?? '') : undefined;

  const primaryLabel = preset?.label ?? 'None';
  const secondaryDisplayLabel = secondaryPreset?.label ?? 'None';

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="row w-full px-3.5 py-2.5 rounded-[var(--radius-sm)] text-[15px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors border border-[var(--border-flat)]"
      >
        {hasSecondary ? (
          <span className="flex-1 row-tight min-w-0">
            <ColorDot colorKey={value} />
            <span className="truncate">{primaryLabel}</span>
            <span className="text-[var(--text-tertiary)]">/</span>
            <ColorDot colorKey={secondaryValue ?? ''} />
            <span className="truncate">{secondaryDisplayLabel}</span>
          </span>
        ) : (
          <>
            <ColorDot colorKey={value} />
            <span className="flex-1 text-left">{primaryLabel}</span>
          </>
        )}
        {open ? <ChevronUp className="h-4 w-4 text-[var(--text-tertiary)]" /> : <ChevronDown className="h-4 w-4 text-[var(--text-tertiary)]" />}
      </button>
      {open && (
        <div className="space-y-3 p-2 rounded-[var(--radius-sm)] border border-[var(--border-flat)] bg-[var(--bg-elevated)]">
          {hasSecondary && (
            <p className="text-[12px] text-[var(--text-tertiary)]">Color</p>
          )}
          <ColorSquarePicker value={value} onChange={onChange} />
          {hasSecondary && (
            <>
              <p className="text-[12px] text-[var(--text-tertiary)]">{secondaryLabel}</p>
              <ColorSquarePicker
                value={secondaryValue ?? ''}
                onChange={(v) => onSecondaryChange?.(v)}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
