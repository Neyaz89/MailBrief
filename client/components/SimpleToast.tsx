import * as React from 'react';
import { useState, useEffect } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  onClose?: () => void;
}

export function SimpleToast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose?.(), 300); // Wait for animation
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!isVisible) return null;

  const typeStyles = {
    success: 'bg-green-500 border-green-600',
    error: 'bg-red-500 border-red-600',
    info: 'bg-blue-500 border-blue-600'
  };

  return (
    <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg text-white font-medium shadow-lg animate-slide-down ${typeStyles[type]}`}>
      <div className="flex items-center gap-2">
        <span>{message}</span>
        <button 
          onClick={() => {
            setIsVisible(false);
            setTimeout(() => onClose?.(), 300);
          }}
          className="ml-2 text-white/80 hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  );
}

// Simple toast manager
export class ToastManager {
  private static toasts: Set<string> = new Set();

  static show(message: string, type: 'success' | 'error' | 'info' = 'info', duration = 3000) {
    const toastId = Date.now().toString();
    this.toasts.add(toastId);

    const toastContainer = document.createElement('div');
    toastContainer.id = `toast-${toastId}`;
    document.body.appendChild(toastContainer);

    const toast = React.createElement(SimpleToast, {
      message,
      type,
      duration,
      onClose: () => {
        this.toasts.delete(toastId);
        document.body.removeChild(toastContainer);
      }
    });

    const root = (window as any).ReactDOM?.createRoot?.(toastContainer) || 
                  (window as any).ReactDOM?.render;
    
    if (root) {
      if (typeof root === 'function') {
        root(toast, toastContainer);
      } else {
        root.render(toast);
      }
    }
  }

  static success(message: string, duration?: number) {
    this.show(message, 'success', duration);
  }

  static error(message: string, duration?: number) {
    this.show(message, 'error', duration);
  }

  static info(message: string, duration?: number) {
    this.show(message, 'info', duration);
  }
}
