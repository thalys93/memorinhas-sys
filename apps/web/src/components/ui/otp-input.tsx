import * as React from 'react';
import { cn } from '@/lib/utils';

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function OtpInput({
  length = 6,
  value,
  onChange,
  onComplete,
  disabled,
  autoFocus = true,
  className,
  ariaLabel = 'Código de verificação',
}: OtpInputProps) {
  const inputsRef = React.useRef<Array<HTMLInputElement | null>>([]);
  const chars = React.useMemo(
    () => value.replace(/\D/g, '').split('').slice(0, length),
    [value, length],
  );

  React.useEffect(() => {
    if (autoFocus) {
      inputsRef.current[0]?.focus();
    }
  }, [autoFocus]);

  const focusAt = (index: number) => {
    const target = inputsRef.current[Math.max(0, Math.min(index, length - 1))];
    target?.focus();
    target?.select();
  };

  const emit = (next: string[]) => {
    const joined = next.join('').slice(0, length);
    onChange(joined);
    if (joined.length === length) {
      onComplete?.(joined);
    }
  };

  const handleChange = (index: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return;

    const next = Array.from({ length }, (_, i) => chars[i] ?? '');
    for (let i = 0; i < digits.length && index + i < length; i += 1) {
      next[index + i] = digits[i];
    }

    emit(next);
    focusAt(index + digits.length);
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const next = Array.from({ length }, (_, i) => chars[i] ?? '');

      if (next[index]) {
        next[index] = '';
        emit(next);
        focusAt(index);
      } else if (index > 0) {
        next[index - 1] = '';
        emit(next);
        focusAt(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAt(index - 1);
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    event: React.ClipboardEvent<HTMLInputElement>,
  ) => {
    const digits = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!digits) return;

    event.preventDefault();
    const next = Array.from({ length }, (_, i) => chars[i] ?? '');
    for (let i = 0; i < digits.length && index + i < length; i += 1) {
      next[index + i] = digits[i];
    }

    emit(next);
    focusAt(index + digits.length);
  };

  return (
    <div
      className={cn('flex justify-center gap-2', className)}
      role="group"
      aria-label={ariaLabel}
    >
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            inputsRef.current[index] = element;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={1}
          value={chars[index] ?? ''}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          disabled={disabled}
          aria-label={`${ariaLabel} — dígito ${index + 1}`}
          className="h-12 w-11 rounded border border-input bg-background text-center text-xl font-semibold tracking-[0.1em] text-foreground ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
      ))}
    </div>
  );
}
