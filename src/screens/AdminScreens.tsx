import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Lock, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CAMPUS_ZONE_FREQUENCY, MONTHLY_ANALYTICS_SERIES } from '../data/demoData';
import { AdminOverviewIllustration, PastelIconOrb } from '../components/PastelDecor';
import type { EmergencyAlertItem } from '../types/app';

export const AdminLoginScreen: React.FC = () => {
  const { signInWithGoogle, isAdmin, setAdminSessionActive, setScreen } = useApp();

  return (
    <div className="max-w-lg mx-auto py-8">
      <div className="pastel-card-glass p-8 space-y-6">
        <div className="flex items-center gap-3.5">
          <PastelIconOrb tone="lavender" size="md">
            <Lock className="w-5 h-5" />
          </PastelIconOrb>
          <h1 className="font-display text-2xl font-bold text-[#493B59]">Admin & Security Login</h1>
        </div>
        <p className="text-sm text-[#6E5F7E] leading-relaxed">
          Administrative actions against Cloud Firestore are gated by verified Firebase Auth admin credentials and RBAC security rules.
        </p>
        <div className="space-y-3">
          <button
            type="button"
            onClick={async () => {
              await signInWithGoogle();
              setScreen('admin_dashboard');
            }}
            className="w-full py-3.5 rounded-full pastel-btn-primary text-sm font-display font-semibold cursor-pointer"
          >
            Sign In with Verified Admin Account
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminSessionActive(true);
              setScreen('admin_dashboard');
            }}
            className="w-full py-3 rounded-full bg-white border border-[#EFE4EE] text-sm font-bold text-[#493B59] hover:bg-[#F1E9FF] cursor-pointer"
          >
            Open Admin Dashboard Preview (Demo)
          </button>
        </div>
        {isAdmin && (
          <p className="text-xs font-bold text-[#287D58] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Admin view unlocked for this session.
          </p>
        )}
      </div>
    </div>
  );
};

export const AdminDashboardScreen: React.FC = () => {
  const {
    adminUsers,
    adminAlerts,
    safetyReports,
    safePlaces,
    volunteers,
    campusIncidents,
    moderateSafetyReport,
    moderateSafePlace,
    moderateVolunteer,
    setScreen,
  } = useApp();

  const pendingReports = safetyReports.filter((r) => r.moderationStatus === 'pending');
  const pendingPlaces = safePlaces.filter((p) => p.verificationStatus === 'pending');
  const pendingVols = volunteers.filter((v) => v.verificationStatus === 'pending');

  const kpis = [
    { label: 'Registered Users', value: adminUsers.length, bg: 'bg-gradient-to-br from-[#EEF6FF] via-[#FFFFFF] to-[#DFEDFF] border-white text-[#2F64BA]' },
    { label: 'Active Alerts', value: adminAlerts.length, bg: 'bg-gradient-to-br from-[#FFF4F1] via-[#FFFFFF] to-[#FFE1DA] border-white text-[#B84737]' },
    { label: 'Pending Review', value: pendingReports.length + pendingPlaces.length + pendingVols.length, bg: 'bg-gradient-to-br from-[#FFFCF0] via-[#FFFFFF] to-[#FFEFD1] border-white text-[#9E6716]' },
    { label: 'Verified Places', value: safePlaces.filter((p) => p.verificationStatus === 'verified').length, bg: 'bg-gradient-to-br from-[#EEFAF3] via-[#FFFFFF] to-[#D9F4E5] border-white text-[#237A55]' },
    { label: 'Campus Incidents', value: campusIncidents.length, bg: 'bg-gradient-to-br from-[#F7F1FF] via-[#FFFFFF] to-[#EBE0FF] border-white text-[#6646BF]' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-[30px] border-2 border-white bg-gradient-to-r from-[#F6F0FF] via-[#FFF6FA] to-[#EBF5FF] p-5 sm:p-6 shadow-[0_14px_32px_-16px_rgba(116,86,201,0.22)] flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-display text-3xl font-bold text-[#493B59]">Admin Operations Overview</h1>
          <p className="text-sm text-[#6E5F7E] mt-1">
            Moderation, verified locations, volunteer screening, and redacted emergency response tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <AdminOverviewIllustration className="w-28 h-20 hidden sm:block shrink-0" />
          <div className="flex flex-wrap gap-2 text-xs">
            <button type="button" onClick={() => setScreen('admin_users')} className="px-4 py-2 rounded-full bg-white border border-white shadow-sm font-bold text-[#493B59] hover:bg-[#F7F1FA] cursor-pointer">
              Users
            </button>
            <button type="button" onClick={() => setScreen('admin_emergencies')} className="px-4 py-2 rounded-full bg-white border border-white shadow-sm font-bold text-[#493B59] hover:bg-[#FFE3DC]/70 cursor-pointer">
              Emergencies
            </button>
            <button type="button" onClick={() => setScreen('admin_analytics')} className="px-5 py-2 rounded-full pastel-btn-primary font-display font-semibold cursor-pointer">
              Analytics
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className={`rounded-[26px] border-2 p-5 space-y-1 shadow-[0_12px_26px_-14px_rgba(116,86,201,0.2)] ${k.bg}`}>
            <p className="text-xs font-bold opacity-85">{k.label}</p>
            <p className="font-display text-3xl font-bold tabular-nums text-[#493B59]">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="pastel-card p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#493B59]">
            Pending Safety Reports ({pendingReports.length})
          </h2>
          {pendingReports.length === 0 ? (
            <p className="text-xs text-[#8A7B99]">Queue cleared.</p>
          ) : (
            pendingReports.map((r) => (
              <div key={r.id} className="border-t border-[#F3E8F1] pt-3 space-y-2 text-xs">
                <p className="font-display font-semibold text-sm text-[#493B59]">{r.title}</p>
                <p className="text-[#6E5F7E]">{r.locationLabel} · {r.severity}</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => moderateSafetyReport(r.id, 'verified')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E4F5EA] text-[#1E5C41] font-bold cursor-pointer"><Check className="w-3.5 h-3.5" /> Verify</button>
                  <button type="button" onClick={() => moderateSafetyReport(r.id, 'rejected')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFDFDA] text-[#A8273E] font-bold cursor-pointer"><X className="w-3.5 h-3.5" /> Reject</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pastel-card p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#493B59]">
            Pending Safe Places ({pendingPlaces.length})
          </h2>
          {pendingPlaces.length === 0 ? (
            <p className="text-xs text-[#8A7B99]">Queue cleared.</p>
          ) : (
            pendingPlaces.map((p) => (
              <div key={p.id} className="border-t border-[#F3E8F1] pt-3 space-y-2 text-xs">
                <p className="font-display font-semibold text-sm text-[#493B59]">{p.name}</p>
                <p className="text-[#6E5F7E]">{p.type.replace('_', ' ')} · {p.address}</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => moderateSafePlace(p.id, 'verified')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E4F5EA] text-[#1E5C41] font-bold cursor-pointer"><Check className="w-3.5 h-3.5" /> Verify</button>
                  <button type="button" onClick={() => moderateSafePlace(p.id, 'rejected')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFDFDA] text-[#A8273E] font-bold cursor-pointer"><X className="w-3.5 h-3.5" /> Reject</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pastel-card p-5 space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#493B59]">
            Volunteer Screening ({pendingVols.length})
          </h2>
          {pendingVols.length === 0 ? (
            <p className="text-xs text-[#8A7B99]">Queue cleared.</p>
          ) : (
            pendingVols.map((v) => (
              <div key={v.id} className="border-t border-[#F3E8F1] pt-3 space-y-2 text-xs">
                <p className="font-display font-semibold text-sm text-[#493B59]">{v.displayName}</p>
                <p className="text-[#6E5F7E]">{v.area} · {v.availability}</p>
                <div className="flex gap-3">
                  <button type="button" onClick={() => moderateVolunteer(v.id, 'verified')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E4F5EA] text-[#1E5C41] font-bold cursor-pointer"><Check className="w-3.5 h-3.5" /> Approve</button>
                  <button type="button" onClick={() => moderateVolunteer(v.id, 'rejected')} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFDFDA] text-[#A8273E] font-bold cursor-pointer"><X className="w-3.5 h-3.5" /> Decline</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const UserManagementScreen: React.FC = () => {
  const { adminUsers, toggleUserAccountStatus } = useApp();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">User & Volunteer Management</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Role-based account status directory (sample data shown in preview mode).
        </p>
      </div>
      <div className="pastel-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#EFE4EE] bg-[#FAF6FF]/70 text-xs font-bold text-[#6E5F7E]">
            <tr>
              <th className="py-3.5 px-5">Member</th>
              <th className="py-3.5 px-4">Role</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Last Active</th>
              <th className="py-3.5 px-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3E8F1]">
            {adminUsers.map((u) => (
              <tr key={u.uid} className="hover:bg-[#FFF8FC]/80">
                <td className="py-3.5 px-5">
                  <p className="font-display font-semibold text-[#493B59]">{u.displayName}</p>
                  <p className="text-xs text-[#6E5F7E]">{u.email}</p>
                </td>
                <td className="py-3.5 px-4 text-xs font-semibold capitalize text-[#6E5F7E]">{u.role.replace('_', ' ')}</td>
                <td className="py-3.5 px-4 text-xs font-bold capitalize text-[#6F53C4]">{u.accountStatus}</td>
                <td className="py-3.5 px-4 text-xs text-[#8A7B99] tabular-nums">{u.lastSeenLabel}</td>
                <td className="py-3.5 px-5 text-right">
                  <button
                    type="button"
                    onClick={() => toggleUserAccountStatus(u.uid)}
                    className="px-3.5 py-1.5 rounded-full bg-[#F1E9FF] text-xs font-bold text-[#5B41A8] hover:brightness-97 cursor-pointer"
                  >
                    {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const EmergencyManagementScreen: React.FC = () => {
  const { adminAlerts, updateAdminAlertStatus } = useApp();
  const nextStates: EmergencyAlertItem['status'][] = ['acknowledged', 'resolved', 'cancelled_false_positive'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Emergency Dispatch Management</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Authorized view with redacted identifiers to protect privacy.
        </p>
      </div>
      <div className="pastel-card divide-y divide-[#F3E8F1]">
        {adminAlerts.map((a) => (
          <div key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-[#493B59]">
                {a.ownerLabel || 'Verified User (Redacted)'} · {a.triggerType.replace(/_/g, ' ')}
              </p>
              <p className="text-xs text-[#6E5F7E] font-mono tabular-nums">
                Status: {a.status} · Mode: {a.deliveryMode.replace(/_/g, ' ')} · {a.lat.toFixed(4)}, {a.lng.toFixed(4)}
              </p>
              {a.notes && <p className="text-xs text-[#6E5F7E]">{a.notes}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {nextStates.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => updateAdminAlertStatus(a.id, st)}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#EFE4EE] text-xs font-bold text-[#493B59] capitalize hover:bg-[#F1E9FF] cursor-pointer"
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SafetyAnalyticsScreen: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#493B59]">Safety Analytics</h1>
        <p className="text-sm text-[#6E5F7E] mt-1">
          Monthly incident trends, average response times, and campus zone frequency (sample reference dataset).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pastel-card p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#493B59]">Monthly Incidents vs Resolved</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_ANALYTICS_SERIES}>
                <XAxis dataKey="month" tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                <YAxis tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#EFE4EE', borderRadius: 16, fontSize: 12, color: '#493B59' }} />
                <Area type="monotone" dataKey="incidents" stroke="#F06A8A" fill="#FFE0EB" fillOpacity={0.72} name="Incidents" />
                <Area type="monotone" dataKey="resolved" stroke="#8565DA" fill="#EFE6FF" fillOpacity={0.85} name="Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="pastel-card p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#493B59]">Average Response Time (Minutes)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_ANALYTICS_SERIES}>
                <XAxis dataKey="month" tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                <YAxis tick={{ fill: '#6E5F7E', fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#EFE4EE', borderRadius: 16, fontSize: 12, color: '#493B59' }} />
                <Bar dataKey="avgResponseMin" fill="#BFA4FF" radius={[12, 12, 0, 0]} name="Avg Minutes" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="pastel-card p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#493B59]">Zone Lighting vs Report Volume</h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CAMPUS_ZONE_FREQUENCY}>
              <XAxis dataKey="zone" tick={{ fill: '#6E5F7E', fontSize: 11 }} />
              <YAxis tick={{ fill: '#6E5F7E', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#EFE4EE', borderRadius: 16, fontSize: 12, color: '#493B59' }} />
              <Bar dataKey="lighting" fill="#89C4FA" radius={[12, 12, 0, 0]} name="Lighting Score" />
              <Bar dataKey="reports" fill="#F99FC0" radius={[12, 12, 0, 0]} name="Reports" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
