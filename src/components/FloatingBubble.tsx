import React, { useRef, useState } from 'react';
import { AlertOctagon, Home, MessageCircle, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FloatingBubble: React.FC = () => {
  const {
    screen,
    setScreen,
    familyChatMessages,
    sendFamilyChatMessage,
    triggerEmergency,
    lastKnownLocation,
    activeAlert,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 20, y: 92 }); // offset from bottom-right
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  // Never show on Home / Dashboard or entry screens
  if (
    screen === 'dashboard' ||
    screen === 'splash' ||
    screen === 'onboarding' ||
    screen === 'login' ||
    screen === 'register'
  ) {
    return null;
  }

  const unreadFromParent = familyChatMessages.filter((m) => m.sender === 'parent' && !m.readByRecipient).length;

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragRef.current.moved = true;
    }
    const maxRight = Math.max(12, window.innerWidth - 76);
    const maxBottom = Math.max(76, window.innerHeight - 90);
    setPos({
      x: Math.min(maxRight, Math.max(12, dragRef.current.origX - dx)),
      y: Math.min(maxBottom, Math.max(76, dragRef.current.origY - dy)),
    });
  };

  const onPointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      setOpen((v) => !v);
    }
    dragRef.current = null;
  };

  return (
    <div
      style={{ right: `${pos.x}px`, bottom: `${pos.y}px` }}
      className="fixed z-40 flex flex-col items-end gap-3"
    >
      {open && (
        <div className="w-80 max-w-[calc(100vw-2rem)] rounded-[26px] bg-white border-2 border-[#DFD2FA] shadow-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#F3EEFF] text-[#6F53C4] flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
              <div>
                <p className="font-display text-xs font-bold text-[#493B59]">SafeCircle Chat Head</p>
                <p className="text-[10px] text-[#6E5F7E]">Quick Parent Chat &amp; SOS</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Minimize chat head"
              className="p-1 rounded-full hover:bg-[#FAF7FC] text-[#6E5F7E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1.5 rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-2.5 text-xs">
            {familyChatMessages.slice(-4).map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <span
                  className={`max-w-[85%] rounded-xl px-2.5 py-1.5 text-[11px] leading-snug ${
                    m.sender === 'user'
                      ? 'bg-[#6F53C4] text-white'
                      : 'bg-white border border-[#EFE4EE] text-[#493B59]'
                  }`}
                >
                  {m.text}
                </span>
              </div>
            ))}
          </div>

          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              sendFamilyChatMessage('user', draft);
              setDraft('');
            }}
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message parent..."
              className="flex-1 min-w-0 pastel-input px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="px-3 py-1.5 rounded-full pastel-btn-primary text-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                const mapsUrl = `https://maps.google.com/?q=${lastKnownLocation.lat.toFixed(5)},${lastKnownLocation.lng.toFixed(5)}`;
                sendFamilyChatMessage('user', `I don't feel safe right now. Location: ${mapsUrl}`);
                triggerEmergency('manual_sos');
                setOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-full pastel-btn-sos text-[11px] font-bold cursor-pointer"
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              Quick SOS
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setScreen('dashboard');
              }}
              className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-full bg-[#FAF7FC] border border-[#EFE4EE] text-[11px] font-bold text-[#493B59] cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-[#6F53C4]" />
              Dashboard
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        aria-label="Toggle SafeCircle Floating Chat Head"
        title="Drag or tap SafeCircle Chat Head"
        className={`relative w-14 h-14 rounded-full shadow-2xl flex items-center justify-center text-white cursor-grab active:cursor-grabbing touch-none transition-transform hover:scale-105 ${
          activeAlert ? 'pastel-btn-sos animate-pulse' : 'pastel-btn-primary'
        }`}
      >
        <MessageCircle className="w-6 h-6" />
        {(unreadFromParent > 0 || activeAlert) && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#E63946] border-2 border-white text-[10px] font-bold flex items-center justify-center">
            {activeAlert ? '!' : unreadFromParent}
          </span>
        )}
      </button>
    </div>
  );
};
