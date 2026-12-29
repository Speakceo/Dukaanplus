import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, children, size = 'md' }: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-navy-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative w-full ${sizeClasses[size]} card max-h-[90vh] overflow-y-auto scrollbar-thin animate-scale-in`}>
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-navy-100">
            <h3 className="text-lg font-bold text-navy-800">{title}</h3>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-navy-100 transition-colors" aria-label="Close">
              <X className="w-5 h-5 text-navy-400" />
            </button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
