import React, { useState, useEffect } from 'react';
import DashboardLayout from '../components/layout/DashboardLayout';
import AlertMap from '../components/alerts/AlertMap';
import LiveReportsFeed from '../components/alerts/LiveReportsFeed';
import { Plus, Loader2, Search } from 'lucide-react';
import api from '../lib/api';
import { useNavigate } from 'react-router-dom';
import AnalysisResult from '../components/dashboard/AnalysisResult';



export default function Alerts() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCounty, setSelectedCounty] = useState('All');
  
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get('/reports/all');
        setReports(res.data);
      } catch (err) {
        console.error("Failed to load alerts", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const counties = ['All', ...new Set(reports.map(r => r.county).filter(Boolean))];
  const filteredReports = selectedCounty === 'All' ? reports : reports.filter(r => r.county === selectedCounty);

  const highRiskCount = new Set(filteredReports.filter(r => r.severity === 'High').map(r => r.county)).size;

  const diseaseCounts = {};
  filteredReports.forEach(r => {
    const d = r.disease || 'Unknown';
    diseaseCounts[d] = (diseaseCounts[d] || 0) + 1;
  });
  const topDisease = Object.entries(diseaseCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

  if (selectedReport) {
    return (
      <DashboardLayout>
        <AnalysisResult 
          isHistoryView={true} 
          reportData={selectedReport} 
          onBack={() => setSelectedReport(null)} 
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
       <div className="space-y-10 fade-in animate-in slide-in-from-bottom-4 duration-500 pt-2 lg:pt-8 w-full">
         
         {/* Header */}
         <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-white/10 pb-8 relative z-50">
           <div className="max-w-2xl">
             <div className="inline-block border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-widest mb-4 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
               Regional Health Network
             </div>
             <h1 className="text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-lg">Community Alerts</h1>
             <p className="text-slate-300 text-base leading-relaxed font-medium max-w-xl">
               Stay updated with active disease outbreaks reported across Kenya's coffee-growing regions. Together, we can mitigate spread through early detection.
             </p>
           </div>
           
           <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 shrink-0 mt-2 md:mt-0">
             <div className="flex flex-col relative z-50">
               <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Filter by County</label>
               <div className="relative">
                 <select 
                   value={selectedCounty}
                   onChange={(e) => setSelectedCounty(e.target.value)}
                   className="bg-[#0d1b12]/90 backdrop-blur-xl border border-white/10 text-white text-sm rounded-2xl px-5 py-3.5 outline-none focus:border-emerald-500/50 appearance-none min-w-[200px] font-bold cursor-pointer hover:border-white/20 transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_10px_20px_-10px_rgba(0,0,0,0.5)]"
                 >
                   {counties.map(c => (
                     <option key={c} value={c} className="bg-[#050a07] text-white">{c === 'All' ? 'All Counties' : c}</option>
                   ))}
                 </select>
                 <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
                    <Search className="w-4 h-4" />
                 </div>
               </div>
             </div>
             
             <button 
               onClick={() => navigate('/dashboard')}
               className="mt-0 sm:mt-6 bg-emerald-500 hover:bg-emerald-400 transition-all text-[#050a07] font-extrabold py-3.5 px-6 rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_15px_30px_-10px_rgba(16,185,129,0.4)] flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 text-sm uppercase tracking-wider"
             >
               <Plus className="w-5 h-5" />
               New Report
             </button>
           </div>
         </div>

         {loading ? (
           <div className="flex flex-col items-center justify-center py-32">
             <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-4" />
             <p className="text-slate-400 font-bold tracking-widest uppercase text-xs">Syncing Regional Data...</p>
           </div>
         ) : (
           
           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 relative z-10">
             
             {/* Map Column: Locked to a clean 750px height on desktop */}
             <div className="flex flex-col h-[500px] lg:h-[750px]">
               <AlertMap 
                 reports={filteredReports} 
                 highRiskCount={highRiskCount}
                 topDisease={topDisease}
                 totalReports={filteredReports.length}
               />
             </div>

          
             <div className="flex flex-col h-[600px] lg:h-[750px]">
               <LiveReportsFeed 
                 reports={filteredReports} 
                 onViewReport={setSelectedReport}
               />
             </div>
             
           </div>
         )}
       </div>
    </DashboardLayout>
  );
}