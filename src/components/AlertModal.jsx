import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function AlertModal({
  isOpen,
  title,
  message,
  type = 'success',
  onClose,
}) {
  if (!isOpen || !message) return null;

  const isError = type === 'error';
  const heading = title || (isError ? 'Something went wrong' : 'Success');
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-100 overflow-hidden">
        <div
          className={`px-6 py-4 text-white flex items-center justify-between ${
            isError ? 'bg-rose-900' : 'bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Icon className={`w-5 h-5 ${isError ? 'text-rose-200' : 'text-emerald-400'}`} />
            <h2 className="text-lg font-bold">{heading}</h2>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5">
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{message}</p>
        </div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 text-white text-xs font-bold rounded cursor-pointer ${
              isError ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-slate-900'
            }`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
