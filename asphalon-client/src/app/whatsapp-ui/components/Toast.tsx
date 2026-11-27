import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { CloseIcon } from '../svg';

type ToastType = 'error' | 'success' | 'info' | 'warning';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

// ASPHALON: Global toast API for use outside React components (like hooks)
let globalShowToast: ((message: string, type?: ToastType) => void) | null = null;

export const toast = {
  show: (message: string, type: ToastType = 'info') => {
    if (globalShowToast) {
      globalShowToast(message, type);
    } else {
      console.log(`Toast (${type}):`, message);
    }
  },
  error: (message: string) => toast.show(message, 'error'),
  success: (message: string) => toast.show(message, 'success'),
  info: (message: string) => toast.show(message, 'info'),
  warning: (message: string) => toast.show(message, 'warning'),
};

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Fallback to global toast if context not available
    return {
      showToast: toast.show,
      showError: toast.error,
      showSuccess: toast.success,
    };
  }
  return context;
}

const typeStyles: Record<ToastType, string> = {
  error: 'bg-red-600',
  success: 'bg-green-600',
  info: 'bg-blue-600',
  warning: 'bg-yellow-600',
};

const typeIcons: Record<ToastType, string> = {
  error: '❌',
  success: '✓',
  info: 'ℹ️',
  warning: '⚠️',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto-remove after 4 seconds
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  const showError = useCallback((message: string) => {
    showToast(message, 'error');
  }, [showToast]);

  const showSuccess = useCallback((message: string) => {
    showToast(message, 'success');
  }, [showToast]);

  // ASPHALON: Register global toast API
  useEffect(() => {
    globalShowToast = showToast;
    return () => {
      globalShowToast = null;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showError, showSuccess }}>
      {children}

      {/* Toast container - fixed at top */}
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[10000] flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`${typeStyles[toast.type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 min-w-[280px] max-w-[400px] pointer-events-auto animate-slideDown`}
          >
            <span className="text-lg">{typeIcons[toast.type]}</span>
            <span className="flex-1 text-sm">{toast.message}</span>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 hover:bg-white/20 rounded transition-colors"
            >
              <CloseIcon className="w-4 h-4 fill-white" />
            </button>
          </div>
        ))}
      </div>

      {/* Animation styles */}
      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export default ToastProvider;
