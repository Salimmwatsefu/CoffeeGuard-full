import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import OutbreakTrendsChart from '../components/admin/OutbreakTrendsChart';
import DiseaseDistributionChart from '../components/admin/DiseaseDistributionChart';
import CountyLeadsList from '../components/admin/CountyLeadsList';
import RecentReportsTable from '../components/admin/RecentReportsTable';
import AdminMap from '../components/admin/AdminMap'; 
import { Download, FileText, AlertCircle, Users, CheckCircle, Loader2, Target } from 'lucide-react';
import api from '../lib/api';

const premiumCardStyle = "bg-[#0d1b12]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-3xl relative overflow-hidden";

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [reportsRes, countRes] = await Promise.all([
          api.get('/reports/all'),
          api.get('/user/count')
        ]);

        const allReports = reportsRes.data;
        setReports(allReports);

        const totalReports = allReports.length;
        const activeOutbreaks = new Set(
          allReports.filter(r => r.severity === 'High').map(r => r.county)
        ).size;
        const totalFarmers = countRes.data?.count || 0;
        
        const totalConfidence = allReports.reduce((sum, r) => sum + (r.confidence || 0), 0);
        const avgConfidence = totalReports > 0 ? (totalConfidence / totalReports).toFixed(1) : '0';

        setStats({
          totalReports,
          activeOutbreaks,
          totalFarmers,
          avgConfidence,
        });
      } catch (err) {
        console.error('Admin data fetch failed', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  const handleExportCSV = () => {
    if (!reports.length) return alert("No data available to export.");

    const headers = ['Date', 'Disease', 'Severity', 'Confidence (%)', 'County'];
    const csvRows = reports.map(r => {
      const date = new Date(r.created_at).toLocaleDateString('en-GB');
      const disease = r.disease || 'Unknown';
      const severity = r.severity || 'Medium';
      const confidence = r.confidence || 0;
      const county = r.county || 'Unknown';
      return `"${date}","${disease}","${severity}","${confidence}","${county}"`;
    });

    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `CoffeeGuard_Admin_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const topStats = stats ? [
    { title: 'Total Reports', value: stats.totalReports.toLocaleString(), subline: 'All-time database records', highlight: 'text-emerald-400', icon: <FileText className="w-5 h-5 text-emerald-400" />, iconBg: 'bg-emerald-500/10' },
    { title: 'Active Outbreaks', value: stats.activeOutbreaks.toString(), subline: 'High-risk county zones', highlight: 'text-red-400', icon: <AlertCircle className="w-5 h-5 text-red-400" />, iconBg: 'bg-red-500/10 border border-red-500/20 shadow-inner' },
    { title: 'Total Farmers', value: stats.totalFarmers.toLocaleString(), subline: 'Registered platform users', highlight: 'text-emerald-400', icon: <Users className="w-5 h-5 text-emerald-400" />, iconBg: 'bg-emerald-500/10' },
    { title: 'Avg. Detection Conf.', value: `${stats.avgConfidence}%`, subline: `Based on ${stats.totalReports} scans`, highlight: 'text-slate-400', icon: <CheckCircle className="w-5 h-5 text-slate-300" />, iconBg: 'bg-white/5' }
  ] : [];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center py-32">
          <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Syncing Admin Data...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
       <div className="space-y-8 fade-in animate-in slide-in-from-bottom-6 duration-700 pt-6 w-full pb-12">
         
         <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-white/10 pb-8 relative z-20">
           <div className="max-w-2xl">
             <div className="inline-block border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
               Global Command Center
             </div>
             <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-3 drop-shadow-lg">Admin Oversight</h1>
             <p className="text-slate-300 text-base font-medium">
               System monitoring, data exports, and outbreak management.
             </p>
           </div>
           
           <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0 mt-2">
             <button 
                onClick={handleExportCSV}
                className="flex w-full sm:w-auto justify-center items-center gap-2.5 bg-[#0d1b12]/80 backdrop-blur-xl border border-white/10 hover:border-emerald-500/40 hover:bg-white/10 transition-all text-white font-extrabold py-3.5 px-6 rounded-2xl shadow-lg uppercase tracking-wider text-xs"
             >
               <Download className="w-4 h-4" />
               Export Report (CSV)
             </button>
           </div>
         </div>

         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
           {topStats.map((stat, i) => (
             <div key={i} className={`${premiumCardStyle} p-7 group hover:border-emerald-500/40 transition-all duration-300`}>
               <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,255,255,0.03),_transparent_50%)] pointer-events-none"></div>
               <div className="flex justify-between items-start mb-6 relative z-10">
                 <div>
                   <p className="text-[11px] font-extrabold text-slate-400 mb-1 uppercase tracking-widest">{stat.title}</p>
                   <h3 className="text-4xl font-black text-white tracking-tight drop-shadow-md">{stat.value}</h3>
                 </div>
                 <div className={`p-3 rounded-2xl ${stat.iconBg} shadow-inner`}>
                   {stat.icon}
                 </div>
               </div>
               <p className={`text-[10px] font-bold uppercase tracking-widest relative z-10 ${stat.highlight}`}>
                  {stat.subline}
               </p>
             </div>
           ))}
         </div>

         <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 relative z-10">
           <div className={`${premiumCardStyle} p-6`}>
              <OutbreakTrendsChart reports={reports} />
           </div>
           <div className={`${premiumCardStyle} p-6`}>
              <DiseaseDistributionChart reports={reports} />
           </div>
         </div>

         <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 relative z-10">
           <div className="xl:col-span-2">
             <div className={`${premiumCardStyle} p-6 overflow-hidden`}>
                <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em] mb-6">
                  <span className="w-1 h-4 bg-emerald-500 rounded-full" />
                  Recent Database Records
                </h3>
                <RecentReportsTable reports={reports} />
             </div>
           </div>
           <div className="xl:col-span-1">
             <div className={`${premiumCardStyle} p-6`}>
               <CountyLeadsList reports={reports} />
             </div>
           </div>
         </div>

         {/* --- ADMIN COMMAND MAP MOVED TO THE BOTTOM --- */}
         <div className={`${premiumCardStyle} p-6 relative z-10`}>
           <div className="flex items-center justify-between mb-6">
             <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em]">
               <Target className="w-5 h-5 text-emerald-500" />
               Global Command Map
             </h3>
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-white/5 px-3 py-1 rounded-full border border-white/10">
               Live Supercluster View
             </span>
           </div>
           
           <div className="h-[600px] w-full rounded-2xl overflow-hidden border border-white/10 shadow-[inset_0_0_20px_rgba(0,0,0,0.5)]">
             <AdminMap reports={reports} />
           </div>
         </div>

       </div>
    </DashboardLayout>
  );
}