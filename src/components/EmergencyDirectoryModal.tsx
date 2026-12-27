import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, PhoneCall, Search, ShieldAlert, X } from 'lucide-react';
import {
  INDIAN_EMERGENCY_HELPLINES,
  type EmergencyHelpline,
} from '../constants/emergency';

export type HelplineFilterCategory = 'all' | 'police' | 'medical' | 'women' | 'child';

export interface EmergencyDirectoryModalProps {
  /** Controls whether the modal is visible. */
  isOpen: boolean;
  /** Callback invoked when the user presses Escape, clicks the backdrop, or clicks Close. */
  onClose: () => void;
}

const CATEGORY_CHIPS: { id: HelplineFilterCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'police', label: 'Police' },
  { id: 'medical', label: 'Medical' },
  { id: 'women', label: 'Women' },
  { id: 'child', label: 'Child' },
];

const CATEGORY_BADGE_STYLES: Record<EmergencyHelpline['category'], string> = {
  national: 'bg-[#FFDFDA] text-[#9C3325] border-[#F5B7AC]',
  police: 'bg-[#EEF6FF] text-[#2F64BA] border-[#C6DDFB]',
  medical: 'bg-[#FFF3EF] text-[#9C3325] border-[#F6CEC2]',
  women: 'bg-[#F5EFFF] text-[#5B41A8] border-[#DFD2FF]',
  child: 'bg-[#E4F5EA] text-[#1E5C41] border-[#8AD1AE]',
};

/**
 * Self-contained, accessible modal displaying Indian emergency helplines
 * with live search, category filtering, click-to-call, and copy-to-clipboard feedback.
 */
export const EmergencyDirectoryModal: React.FC<EmergencyDirectoryModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<HelplineFilterCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const filteredHelplines = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return INDIAN_EMERGENCY_HELPLINES.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category;
      if (!matchesCategory) return false;
      if (!normalized) return true;
      return (
        item.label.toLowerCase().includes(normalized) ||
        item.description.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized) ||
        item.number.toLowerCase().includes(normalized)
      );
    });
  }, [query, category]);

  const handleCopyNumber = async (item: EmergencyHelpline) => {
    try {
      await navigator.clipboard.writeText(item.number);
      setCopiedId(item.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-directory-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#2E223D]/40 backdrop-blur-sm"
    >
      <div className="pastel-card w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden border-2 border-white shadow-[0_24px_60px_-18px_rgba(73,59,89,0.35)]">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#F3E8F1] bg-gradient-to-r from-[#FFF5F0] via-[#FFF9FC] to-[#F3ECFF] flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFDFDA] border border-[#F5B7AC] flex items-center justify-center text-[#C83752] shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="emergency-directory-title"
                className="font-display text-lg sm:text-xl font-bold text-[#493B59]"
              >
                Indian Emergency Helpline Directory
              </h2>
              <p className="text-xs text-[#6E5F7E] mt-0.5">
                24x7 toll-free national, police, medical, women, and child support numbers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency directory"
            className="p-2 rounded-full bg-white/80 border border-[#EFE4EE] text-[#6E5F7E] hover:text-[#493B59] hover:bg-white cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Category Chips */}
        <div className="p-4 sm:px-6 space-y-3 border-b border-[#F3E8F1] bg-[#FAF7FC]/70">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A7B99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by helpline name, category, or number (e.g. 112, Women)..."
              aria-label="Search emergency helplines"
              className="w-full pastel-input pl-10 pr-4 py-2.5 text-xs"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter helplines by category">
            {CATEGORY_CHIPS.map((chip) => {
              const active = category === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setCategory(chip.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-[#6F53C4] text-white border-[#6F53C4]'
                      : 'bg-white text-[#6E5F7E] border-[#EFE4EE] hover:text-[#493B59]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Helpline List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3">
          {filteredHelplines.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="font-display text-sm font-semibold text-[#493B59]">
                No matching helplines found
              </p>
              <p className="text-xs text-[#6E5F7E]">
                Try clearing your search or selecting the &ldquo;All&rdquo; category.
              </p>
            </div>
          ) : (
            filteredHelplines.map((item) => {
              const isCopied = copiedId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#EFE4EE] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-[#493B59] tabular-nums">
                        {item.number}
                      </span>
                      <span className="font-display text-sm font-semibold text-[#493B59]">
                        {item.label}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                          CATEGORY_BADGE_STYLES[item.category]
                        }`}
                      >
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5F7E] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyNumber(item)}
                      aria-label={`Copy ${item.number} for ${item.label}`}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold cursor-pointer transition ${
                        isCopied
                          ? 'bg-[#E4F5EA] border-[#8AD1AE] text-[#1E5C41]'
                          : 'bg-[#FAF7FC] border-[#EFE4EE] text-[#493B59] hover:bg-[#F3ECFF]'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy number
                        </>
                      )}
                    </button>
                    <a
                      href={item.telHref}
                      aria-label={`Call ${item.label} at ${item.number}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2D8A64] text-white text-xs font-bold hover:brightness-95 transition"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Call {item.number}
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default EmergencyDirectoryModal;
