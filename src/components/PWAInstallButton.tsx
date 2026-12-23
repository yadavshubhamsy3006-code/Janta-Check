import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'hero';
}

export function PWAInstallButton({ variant = 'navbar' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already running as an installed standalone phone app, suppress the install prompt
  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={
          variant === 'hero'
            ? 'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#10B981] hover:bg-[#059669] transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'hero'
              ? 'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-[#14213D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0'
              : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#14213D] border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-3.5 h-3.5 text-[#10B981]" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#14213D]">
                  Install Janta Check on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close iOS install instructions"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-600 list-decimal pl-5">
                <li>
                  Tap the <strong className="text-[#14213D]">Share</strong> icon in Safari’s bottom toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#14213D]">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-[#14213D]">Add</strong> to launch Janta Check as a full-screen phone app.
                </li>
              </ol>
              <div className="flex items-center justify-between gap-2 pt-2">
                <Link
                  to="/mobile-app"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-xs font-semibold text-[#10B981] hover:underline"
                >
                  More Phone &amp; APK Options
                </Link>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="px-4 py-2 rounded-lg bg-[#14213D] text-white text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <Link
      to="/mobile-app"
      className={
        variant === 'hero'
          ? 'inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-[#14213D] bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0'
          : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#14213D] border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0'
      }
    >
      <Smartphone className="w-3.5 h-3.5 text-[#10B981]" />
      <span>Phone App / APK</span>
    </Link>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Cached civic pages available</span>
    </div>
  );
}
