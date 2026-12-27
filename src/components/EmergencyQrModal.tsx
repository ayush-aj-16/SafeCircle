import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Download, MapPin, PhoneCall, QrCode, ShieldAlert, X } from 'lucide-react';

export interface EmergencyQrPayload {
  name: string;
  address: string;
  parentName: string;
  parentPhone: string;
  blood: string;
  weight?: string;
  medical: string;
}

export function buildEmergencyQrUrl(payload: EmergencyQrPayload): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const params = new URLSearchParams({
    emergency_qr: '1',
    name: payload.name,
    address: payload.address,
    parentName: payload.parentName,
    parentPhone: payload.parentPhone,
    blood: payload.blood,
    ...(payload.weight ? { weight: payload.weight } : {}),
    medical: payload.medical,
  });
  return `${origin}/?${params.toString()}`;
}

export function parseEmergencyQrFromUrl(): EmergencyQrPayload | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('emergency_qr') !== '1') return null;
  return {
    name: params.get('name') || 'SafeCircle Member',
    address: params.get('address') || 'Address not provided',
    parentName: params.get('parentName') || 'Parent / Guardian',
    parentPhone: params.get('parentPhone') || '112',
    blood: params.get('blood') || 'Not specified',
    weight: params.get('weight') || 'Not specified',
    medical: params.get('medical') || 'None listed',
  };
}

export const EmergencyQrModal: React.FC<{
  open: boolean;
  onClose: () => void;
  payload: EmergencyQrPayload;
  onPreviewScan: () => void;
}> = ({ open, onClose, payload, onPreviewScan }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const qrUrl = useMemo(() => buildEmergencyQrUrl(payload), [payload]);

  useEffect(() => {
    if (!open) return;
    QRCode.toDataURL(qrUrl, { width: 260, margin: 2, color: { dark: '#493B59', light: '#FFFFFF' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [open, qrUrl]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-[28px] bg-white border border-[#EFE4EE] shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#493B59] flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#6F53C4]" />
            Emergency ID QR Code
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Emergency QR"
            className="p-1.5 rounded-full hover:bg-[#F7F1FA] text-[#6E5F7E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#6E5F7E] leading-relaxed">
          If the user is unconscious or unable to speak, anyone can scan this QR code to view their address, parent/guardian phone number, blood group, and medical notes.
        </p>

        <div className="flex justify-center py-2">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Emergency ID QR Code"
              className="w-56 h-56 rounded-2xl border border-[#EFE4EE] p-2 bg-white"
            />
          ) : (
            <div className="w-56 h-56 rounded-2xl border border-[#EFE4EE] flex items-center justify-center text-xs text-[#8A7B99]">
              Generating QR…
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-3.5 text-xs space-y-1 text-[#493B59]">
          <p><span className="font-bold">Name:</span> {payload.name}</p>
          <p><span className="font-bold">Address:</span> {payload.address}</p>
          <p><span className="font-bold">Parent / Guardian:</span> {payload.parentName} ({payload.parentPhone})</p>
          <p><span className="font-bold">Blood Group:</span> {payload.blood}{payload.weight ? ` · Weight: ${payload.weight}` : ''}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download="safecircle-emergency-qr.png"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#E5DCE9] text-xs font-bold text-[#493B59] hover:bg-[#FAF7FC]"
            >
              <Download className="w-3.5 h-3.5" />
              Save QR
            </a>
          )}
          <button
            type="button"
            onClick={onPreviewScan}
            className="flex-1 px-4 py-2.5 rounded-full bg-white border border-[#E5DCE9] text-xs font-bold text-[#6F53C4] hover:bg-[#F5EFFF] cursor-pointer"
          >
            Preview Scanned Info
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmergencyQrScanView: React.FC<{
  payload: EmergencyQrPayload;
  onExit: () => void;
}> = ({ payload, onExit }) => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-[30px] border-2 border-[#F5B7AC] bg-white shadow-xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FFE3DC] text-[#C83752] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#C83752]">
                First-Responder Emergency Info
              </p>
              <h1 className="font-display text-2xl font-bold text-[#493B59]">{payload.name}</h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-1.5 rounded-full bg-[#FAF7FC] border border-[#EFE4EE] text-xs font-bold text-[#493B59] cursor-pointer"
          >
            Back
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="rounded-2xl bg-[#FFF8F6] border border-[#F8D6CC] p-4 space-y-1">
            <p className="text-xs font-bold text-[#9C3325] flex items-center gap-1.5">
              <PhoneCall className="w-3.5 h-3.5" />
              Parent / Guardian Emergency Contact
            </p>
            <p className="font-bold text-[#493B59]">{payload.parentName}</p>
            <a
              href={`tel:${payload.parentPhone}`}
              className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-full bg-[#2D8A64] text-white text-xs font-bold"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Call {payload.parentPhone}
            </a>
          </div>

          <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4 space-y-1">
            <p className="text-xs font-bold text-[#6E5F7E] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Home / Contact Address
            </p>
            <p className="text-sm font-semibold text-[#493B59]">{payload.address}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4">
              <p className="text-xs font-bold text-[#6E5F7E]">Blood Group &amp; Weight</p>
              <p className="text-lg font-bold text-[#C83752] mt-0.5">
                {payload.blood}{payload.weight ? ` · ${payload.weight}` : ''}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF7FC] border border-[#EFE4EE] p-4">
              <p className="text-xs font-bold text-[#6E5F7E]">Medical Notes</p>
              <p className="text-xs font-semibold text-[#493B59] mt-0.5">{payload.medical}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
