'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface CurrencyInputProps {
  label?: string;
  error?: string;
  hint?: string;
  id?: string;
  required?: boolean;
  value?: number | null;
  onValueChange?: (value: number | undefined) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Campo de moeda no estilo "caixa registradora":
 * - Só aceita dígitos
 * - Cada dígito digitado empurra os anteriores para a esquerda
 * - Exemplo: digitar 1, 2, 3, 4 → 0,01 → 0,12 → 1,23 → 12,34
 * - O valor enviado ao RHF é sempre um float (ex: 12.34)
 */
function formatCents(cents: number): string {
  const str = String(cents).padStart(3, '0');
  const intPart = str.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decPart = str.slice(-2);
  return `${intPart || '0'},${decPart}`;
}

export function CurrencyInput({
  label,
  error,
  hint,
  id,
  required,
  value,
  onValueChange,
  placeholder = '0,00',
  className,
  disabled,
}: CurrencyInputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  const [cents, setCents] = React.useState<number>(() =>
    value != null ? Math.round(value * 100) : 0
  );
  const [touched, setTouched] = React.useState(value != null);

  // Sincroniza o estado interno quando o `value` externo muda (ex: o form
  // é resetado por fora). Em vez de useEffect (que causaria um render extra
  // "committado" com o valor antigo antes de corrigir), ajustamos o estado
  // durante o próprio render — padrão recomendado pelo React para esse caso.
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [valorAnterior, setValorAnterior] = React.useState(value);
  if (value !== valorAnterior) {
    setValorAnterior(value);
    setCents(value != null ? Math.round(value * 100) : 0);
    setTouched(value != null);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;

    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      const next = cents * 10 + parseInt(e.key, 10);
      if (next > 999999999) return;
      setCents(next);
      setTouched(true);
      onValueChange?.(next / 100);
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = Math.floor(cents / 10);
      setCents(next);
      if (next === 0) {
        setTouched(false);
        onValueChange?.(undefined);
      } else {
        onValueChange?.(next / 100);
      }
    }
  }

  const displayValue = touched ? formatCents(cents) : '';

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-slate-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 select-none">
          R$
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          placeholder={placeholder}
          value={displayValue}
          onChange={() => {}}
          onKeyDown={handleKeyDown}
          className={cn(
            'h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-0 focus:border-transparent',
            'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500',
            error && 'border-red-500 focus:ring-red-500',
            className
          )}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}