import type { ReactNode } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  type: ToastType;
  message: string;
}

const config = {
  success: { icon: CheckCircle2, bg: 'bg-mint-50', border: 'border-mint-200', text: 'text-mint-700', iconColor: 'text-mint-500' },
  error: { icon: XCircle, bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', iconColor: 'text-red-500' },
  warning: { icon: AlertCircle, bg: 'bg-gold-50', border: 'border-gold-200', text: 'text-gold-700', iconColor: 'text-gold-500' },
  info: { icon: Info, bg: 'bg-navy-50', border: 'border-navy-200', text: 'text-navy-600', iconColor: 'text-navy-400' },
};

export function Toast({ type, message }: ToastProps) {
  const c = config[type];
  const Icon = c.icon;
  return (
    <div className={`flex items-center gap-3 rounded-xl border ${c.bg} ${c.border} px-4 py-3 shadow-navy animate-slide-in`}>
      <Icon className={`w-5 h-5 ${c.iconColor} flex-shrink-0`} />
      <p className={`text-sm font-medium ${c.text}`}>{message}</p>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && <div className="mb-4 p-4 rounded-2xl bg-navy-50 text-navy-300">{icon}</div>}
      <h3 className="text-lg font-semibold text-navy-700">{title}</h3>
      {description && <p className="mt-1.5 text-sm text-navy-400 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="card p-6 space-y-3">
      <div className="skeleton h-6 w-1/3" />
      <div className="skeleton h-4 w-2/3" />
      <div className="skeleton h-4 w-1/2" />
    </div>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="w-8 h-8 border-3 border-navy-200 border-t-mint-400 rounded-full animate-spin" />
    </div>
  );
}
