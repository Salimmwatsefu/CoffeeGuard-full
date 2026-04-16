import React from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import LocalRadarMap from '../components/dashboard/LocalRadarMap';

export default function MyRadarPage() {
  return (
    <DashboardLayout>
      <div className="pt-2 w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
         {/* Optional Page-level breadcrumb/badge */}
         <div className="inline-block border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-2 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
           Personalized Security Zone
         </div>
         
         <LocalRadarMap />
      </div>
    </DashboardLayout>
  );
}