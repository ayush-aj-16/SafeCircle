import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

/**
 * Reusable fixed top banner that listens to browser online/offline events.
 * Shows an offline notice when disconnected, a 3-second "Back online" notice
 * upon reconnection, and renders null when steadily online.
 */
export function NetworkStatusBanner() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [showBackOnline, setShowBackOnline] = useState(false);
  const wasOfflineRef = useRef(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const timerRef = useRef(null);

  useEffect(() => {
    const clearReconnectTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const handleOffline = () => {
      clearReconnectTimer();
      wasOfflineRef.current = true;
      setShowBackOnline(false);
      setIsOnline(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setShowBackOnline(true);
        clearReconnectTimer();
        timerRef.current = window.setTimeout(() => {
          setShowBackOnline(false);
          timerRef.current = null;
        }, 3000);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearReconnectTimer();
    };
  }, []);

  if (isOnline && !showBackOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[120] px-4 pointer-events-none"
    >
      {!isOnline ? (
        <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF1D9]/95 backdrop-blur-md border border-[#F3D5A3] text-[#6B4B16] shadow-[0_10px_28px_-10px_rgba(194,120,26,0.35)] text-xs font-display font-semibold">
          <WifiOff className="w-3.5 h-3.5 text-[#C2781A] shrink-0" />
          <span>You&apos;re offline — live alerts may be delayed.</span>
        </div>
      ) : (
        <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E4F5EA]/95 backdrop-blur-md border border-[#8AD1AE] text-[#1E5C41] shadow-[0_10px_28px_-10px_rgba(45,138,100,0.32)] text-xs font-display font-semibold">
          <Wifi className="w-3.5 h-3.5 text-[#2D8A64] shrink-0" />
          <span>Back online</span>
        </div>
      )}
    </div>
  );
}

export default NetworkStatusBanner;
