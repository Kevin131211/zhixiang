import React, { useEffect } from 'react';

interface ToastProps {
  type: 'success' | 'error';
  message: string;
  onClose: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({ type, message, onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50 animate-slide-down">
      <div
        className={`px-6 py-4 rounded-full shadow-lg backdrop-blur-sm border ${
          type === 'success'
            ? 'bg-surface-white/95 border-terracotta text-ink'
            : 'bg-terracotta text-white border-terracotta'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="text-sm">
            {type === 'success' ? '[成功]' : '[失败]'}
          </span>
          <span className="font-medium">{message}</span>
          <button
            onClick={onClose}
            className="ml-2 hover:opacity-70 transition"
            aria-label="关闭"
          >
            X
          </button>
        </div>
      </div>
    </div>
  );
};

export default Toast;
