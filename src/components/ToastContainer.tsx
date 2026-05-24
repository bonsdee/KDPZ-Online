import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle, HelpCircle, Trash2, ShoppingBag, ShieldAlert } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

export interface ConfirmItem {
  id: string;
  message: string;
  resolve: (value: boolean) => void;
  options?: {
    title?: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info' | 'success'; 
  };
}

type ToastListener = (toast: ToastItem) => void;
type ConfirmListener = (confirm: ConfirmItem | null) => void;

class ToastManager {
  private listeners: ToastListener[] = [];
  private confirmListeners: ConfirmListener[] = [];
  private nextId = 0;

  subscribe(listener: ToastListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  subscribeConfirm(listener: ConfirmListener) {
    this.confirmListeners.push(listener);
    return () => {
      this.confirmListeners = this.confirmListeners.filter((l) => l !== listener);
    };
  }

  show(message: string, type: ToastType = 'info', duration = 4000) {
    const id = `toast-${this.nextId++}`;
    const toast: ToastItem = { id, message, type, duration };
    this.listeners.forEach((listener) => listener(toast));
    return id;
  }

  success(msg: string, duration?: number) {
    return this.show(msg, 'success', duration);
  }

  error(msg: string, duration?: number) {
    return this.show(msg, 'error', duration);
  }

  info(msg: string, duration?: number) {
    return this.show(msg, 'info', duration);
  }

  warning(msg: string, duration?: number) {
    return this.show(msg, 'warning', duration);
  }

  confirm(message: string, options?: ConfirmItem['options']): Promise<boolean> {
    return new Promise((resolve) => {
      const id = `confirm-${this.nextId++}`;
      const item: ConfirmItem = {
        id,
        message,
        resolve: (val: boolean) => {
          resolve(val);
          // clear the active confirm dialog
          this.confirmListeners.forEach((listener) => listener(null));
        },
        options
      };
      // Dispatch active confirming dialog
      this.confirmListeners.forEach((listener) => listener(item));
    });
  }
}

export const toast = new ToastManager();

// Automatically intercept standard window.alert calls
if (typeof window !== 'undefined') {
  window.alert = (message: string) => {
    const lowerMessage = String(message).toLowerCase();
    let type: ToastType = 'info';

    if (
      lowerMessage.includes('successful') ||
      lowerMessage.includes('congratulations') ||
      lowerMessage.includes('success') ||
      lowerMessage.includes('posted') ||
      lowerMessage.includes('placed') ||
      lowerMessage.includes('claimed') ||
      lowerMessage.includes('secured')
    ) {
      type = 'success';
    } else if (
      lowerMessage.includes('error') ||
      lowerMessage.includes('fail') ||
      lowerMessage.includes('invalid') ||
      lowerMessage.includes('denied') ||
      lowerMessage.includes('missing') ||
      lowerMessage.includes('restricted') ||
      lowerMessage.includes('insufficient') ||
      lowerMessage.includes('unsuccessful')
    ) {
      type = 'error';
    } else if (
      lowerMessage.includes('please') ||
      lowerMessage.includes('warning') ||
      lowerMessage.includes('attention') ||
      lowerMessage.includes('sure')
    ) {
      type = 'warning';
    }

    toast.show(message, type, type === 'error' ? 6000 : 4000);
    console.log('[Intercepted Alert]:', message, `(type: ${type})`);
  };
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeConfirm, setActiveConfirm] = useState<ConfirmItem | null>(null);

  useEffect(() => {
    const unsubToasts = toast.subscribe((newToast) => {
      setToasts((prev) => [...prev, newToast]);
    });
    const unsubConfirm = toast.subscribeConfirm((item) => {
      setActiveConfirm(item);
    });
    return () => {
      unsubToasts();
      unsubConfirm();
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <>
      {/* Toast Corner Hub */}
      <div className="fixed top-24 left-4 right-4 md:left-auto md:right-6 z-50 flex flex-col gap-3 md:w-full md:max-w-sm pointer-events-none">
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => (
            <ToastCard key={item.id} item={item} onClose={removeToast} />
          ))}
        </AnimatePresence>
      </div>

      {/* Confirmation Overlay Modal */}
      <AnimatePresence>
        {activeConfirm && (
          <ConfirmOverlay item={activeConfirm} />
        )}
      </AnimatePresence>
    </>
  );
}

interface ToastCardProps {
  key?: string;
  item: ToastItem;
  onClose: (id: string) => void;
}

function ToastCard({ item, onClose }: ToastCardProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(item.id);
    }, item.duration || 4000);

    return () => clearTimeout(timer);
  }, [item, onClose]);

  const theme = {
    success: {
      border: 'border-emerald-500/30',
      bg: 'bg-[#0b1b14]/90',
      accent: 'bg-emerald-500',
      text: 'text-emerald-400',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
    },
    error: {
      border: 'border-rose-500/30',
      bg: 'bg-[#1c0d0f]/90',
      accent: 'bg-rose-500',
      text: 'text-rose-400',
      icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
    },
    warning: {
      border: 'border-amber-500/30',
      bg: 'bg-[#1b150c]/90',
      accent: 'bg-amber-500',
      text: 'text-amber-400',
      icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
    },
    info: {
      border: 'border-cyan-500/30',
      bg: 'bg-[#0b171c]/90',
      accent: 'bg-cyan-500',
      text: 'text-cyan-400',
      icon: <Info className="w-5 h-5 text-cyan-400 shrink-0" />
    }
  }[item.type];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className={`relative flex items-start gap-3.5 p-4 rounded-xl border ${theme.border} ${theme.bg} shadow-2xl backdrop-blur-md pointer-events-auto overflow-hidden min-h-[56px] max-w-full font-sans`}
      style={{ boxShadow: '0 20px 45px -15px rgba(0, 0, 0, 0.7)' }}
    >
      <div className={`absolute top-0 bottom-0 left-0 w-1 ${theme.accent}`} />
      <div className="mt-0.5">{theme.icon}</div>
      <div className="flex-1 text-sm text-zinc-100 font-medium leading-relaxed select-text">
        {item.message}
      </div>
      <button
        onClick={() => onClose(item.id)}
        className="text-zinc-500 hover:text-zinc-200 transition-colors p-0.5 rounded-md hover:bg-white/5 shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
      <div className="absolute bottom-0 left-1 right-0 h-[2px] bg-white/5">
        <motion.div
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: (item.duration || 4000) / 1000, ease: 'linear' }}
          className={`h-full ${theme.accent}`}
        />
      </div>
    </motion.div>
  );
}

function ConfirmOverlay({ item }: { item: ConfirmItem }) {
  const opType = item.options?.type || 'warning';

  const styles = {
    danger: {
      title: 'Action Consent Request',
      brandColor: 'bg-red-500 border-red-400',
      accentText: 'text-red-400',
      accentBorder: 'border-red-500/20',
      glow: 'shadow-red-500/10',
      accentBg: 'bg-red-950/20',
      icon: <Trash2 className="w-6 h-6 text-red-400" />,
      btnConfirm: 'bg-red-500 hover:bg-red-600 hover:shadow-red-500/20 text-white font-bold border border-red-400',
    },
    success: {
      title: 'Authorize Transaction',
      brandColor: 'bg-emerald-500 border-emerald-400',
      accentText: 'text-emerald-400',
      accentBorder: 'border-emerald-500/20',
      glow: 'shadow-emerald-500/10',
      accentBg: 'bg-emerald-950/20',
      icon: <ShoppingBag className="w-6 h-6 text-emerald-400" />,
      btnConfirm: 'bg-emerald-500 hover:bg-emerald-600 hover:shadow-emerald-500/20 text-black font-black border border-emerald-400',
    },
    warning: {
      title: 'Security Clearance Requested',
      brandColor: 'bg-amber-500 border-amber-400',
      accentText: 'text-amber-400',
      accentBorder: 'border-amber-500/20',
      glow: 'shadow-amber-500/10',
      accentBg: 'bg-amber-950/20',
      icon: <ShieldAlert className="w-6 h-6 text-amber-400" />,
      btnConfirm: 'bg-amber-500 hover:bg-amber-600 hover:shadow-amber-500/20 text-black font-bold border border-amber-400',
    },
    info: {
      title: 'Decision Requested',
      brandColor: 'bg-cyan-500 border-cyan-400',
      accentText: 'text-cyan-400',
      accentBorder: 'border-cyan-500/20',
      glow: 'shadow-cyan-500/10',
      accentBg: 'bg-cyan-950/20',
      icon: <HelpCircle className="w-6 h-6 text-cyan-400" />,
      btnConfirm: 'bg-cyan-500 hover:bg-cyan-600 hover:shadow-cyan-500/20 text-black font-bold border border-cyan-500',
    }
  }[opType];

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      {/* Dim backdrop closing fallback */}
      <div 
        className="absolute inset-0 cursor-pointer" 
        onClick={() => item.resolve(false)}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10, transition: { duration: 0.15 } }}
        className={`relative max-w-md w-full bg-zinc-950/95 border border-white/10 rounded-2xl flex flex-col p-6 shadow-2xl ${styles.glow} backdrop-blur-xl pointer-events-auto overflow-hidden font-sans`}
      >
        {/* Sleek top ambient accent gradient shine */}
        <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-${opType === 'danger' ? 'red-500' : opType === 'success' ? 'emerald-500' : 'amber-500'} to-transparent`} />

        {/* Header Icon + Label */}
        <div className="flex items-center gap-4 mb-4">
          <div className="p-3 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-center shadow-inner">
            {styles.icon}
          </div>
          <div>
            <span className={`text-[10px] font-mono font-black uppercase tracking-widest ${styles.accentText}`}>
              System Interaction
            </span>
            <h3 className="text-base font-black text-white italic tracking-tight uppercase">
              {item.options?.title || styles.title}
            </h3>
          </div>
        </div>

        {/* Message Panel content */}
        <div className={`p-4 rounded-xl border ${styles.accentBorder} ${styles.accentBg} mb-5`}>
          <p className="text-sm font-medium text-zinc-100 leading-relaxed">
            {item.message}
          </p>
        </div>

        {/* Button Panel bar controls */}
        <div className="flex flex-col sm:flex-row gap-3 justify-end mt-2">
          <button
            type="button"
            onClick={() => item.resolve(false)}
            className="w-full sm:w-auto h-11 px-5 rounded-xl font-bold uppercase tracking-widest text-[10px] text-zinc-400 border border-white/5 bg-white/5 hover:bg-white/10 hover:text-white transition-all active:scale-[0.98]"
          >
            {item.options?.cancelText || 'Decline'}
          </button>
          
          <button
            type="button"
            onClick={() => item.resolve(true)}
            className={`w-full sm:w-auto h-11 px-6 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg hover:scale-[1.02] active:scale-[0.97] transition-all flex items-center justify-center gap-2 ${styles.btnConfirm}`}
          >
            {item.options?.confirmText || 'Authorize'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

