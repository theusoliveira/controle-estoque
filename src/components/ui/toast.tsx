'use client';

import * as React from 'react';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { X, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastData {
  id: string;
  message: string;
  type: 'success' | 'error';
  action?: ToastAction;
  /** Toasts com ação (ex: "Atualizar") não somem sozinhos. */
  duracaoMs?: number;
}

interface ToastContextType {
  toast: (message: string, type?: 'success' | 'error', action?: ToastAction) => void;
}

const ToastContext = React.createContext<ToastContextType>({ toast: () => {} });

export function useToast() {
  return React.useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastData[]>([]);

  const toast = React.useCallback((message: string, type: 'success' | 'error' = 'success', action?: ToastAction) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type, action }]);
    if (!action) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    }
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {toasts.map((t) => (
          <ToastPrimitive.Root
            key={t.id}
            open
            className={cn(
              'flex items-start gap-3 rounded-xl border p-4 shadow-lg',
              'data-[state=open]:animate-in data-[state=closed]:animate-out',
              'data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full',
              'data-[state=open]:slide-in-from-top-full',
              t.type === 'success' ? 'bg-white border-green-200' : 'bg-white border-red-200'
            )}
          >
            {t.type === 'success' ? (
              <CheckCircle2 size={18} className="text-green-600 mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={18} className="text-red-600 mt-0.5 shrink-0" />
            )}
            <div className="flex-1 flex flex-col gap-2">
              <ToastPrimitive.Description className="text-sm text-slate-700">
                {t.message}
              </ToastPrimitive.Description>
              {t.action && (
                <button
                  onClick={t.action.onClick}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 transition-colors"
                >
                  <RefreshCw size={12} />
                  {t.action.label}
                </button>
              )}
            </div>
            <ToastPrimitive.Close className="text-slate-400 hover:text-slate-600">
              <X size={14} />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
