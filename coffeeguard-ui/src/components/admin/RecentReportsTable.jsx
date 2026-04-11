import React, { useState, useEffect, useMemo } from 'react';
import { Search, Clock, CheckCircle2, AlertTriangle, Loader2, Filter } from 'lucide-react';
import api from '../../lib/api';
import TableRowActions from './TableRowActions'; // Ensure path is correct

const premiumCardStyle = "bg-[#0d1b12]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-[2rem] relative overflow-hidden";

export default function RecentReportsTable() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('All');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get('/reports/all');
        setReports(res.data);
      } catch (err) {
        console.error("Failed to load admin reports", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  // 1. Derive unique counties for the dropdown
  const counties = useMemo(() => {
    const unique = ['All', ...new Set(reports.map(r => r.county).filter(Boolean))];
    return unique;
  }, [reports]);

  // 2. Perform the filtering (Search + Dropdown)
  const filteredReports = useMemo(() => {
    return reports.filter(report => {
      const matchesCounty = selectedCounty === 'All' || report.county === selectedCounty;
      const matchesSearch = 
        report.disease?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.county?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(report.id).includes(searchTerm);
      
      return matchesCounty && matchesSearch;
    });
  }, [reports, searchTerm, selectedCounty]);

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return isNaN(d) ? 'Recent' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const severityColor = (sev) => {
    if (sev === 'High') return 'bg-red-500/10 text-red-400 border-red-500/20';
    if (sev === 'Medium') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
  };

  return (
    <div className={premiumCardStyle}>
      
      {/* Table Header area */}
      <div className="p-6 md:p-8 flex flex-col md:flex-row items-center justify-between border-b border-white/5 gap-6">
        <div>
           <h3 className="text-xl font-extrabold text-white mb-1 tracking-tight">Database Records</h3>
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest opacity-60">Real-time submission monitoring</p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto relative z-30">
          {/* Search Input */}
          <div className="relative flex-1 md:w-[280px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500/50" />
            <input 
              type="text" 
              placeholder="Search ID, Disease or Region..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-black/40 backdrop-blur-md border border-white/10 text-white text-sm font-bold rounded-xl py-3 pl-11 pr-4 outline-none focus:border-emerald-500/40 transition-all placeholder:text-slate-600" 
            />
          </div>
          
          {/* County Dropdown */}
          <div className="relative hidden sm:block">
            <select 
              value={selectedCounty}
              onChange={(e) => setSelectedCounty(e.target.value)}
              className="bg-black/40 backdrop-blur-md border border-white/10 text-slate-300 text-xs font-black rounded-xl py-3.5 pl-4 pr-10 outline-none appearance-none cursor-pointer hover:border-white/20 transition-all shrink-0 uppercase tracking-widest"
            >
              {counties.map(c => (
                <option key={c} value={c} className="bg-[#050a07] text-white">{c === 'All' ? 'All Regions' : c}</option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
               <Filter className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Table Data */}
      <div className="overflow-x-auto min-h-[400px]">
        {loading ? (
             <div className="flex flex-col items-center justify-center h-[400px] text-emerald-500">
                <Loader2 className="w-8 h-8 animate-spin mb-4" />
                <p className="font-extrabold text-[10px] uppercase tracking-[0.2em] text-slate-400">Syncing database...</p>
             </div>
        ) : filteredReports.length === 0 ? (
             <div className="flex flex-col items-center justify-center h-[400px]">
                <p className="font-extrabold text-sm text-slate-500 uppercase tracking-widest">No matching records found.</p>
             </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 text-[10px] font-black uppercase tracking-[0.15em] text-slate-500 bg-black/10">
                <th className="py-5 px-8 whitespace-nowrap">Sample</th>
                <th className="py-5 px-8 whitespace-nowrap">Identity</th>
                <th className="py-5 px-8 whitespace-nowrap">Region</th>
                <th className="py-5 px-8 whitespace-nowrap">Classification</th>
                <th className="py-5 px-8 whitespace-nowrap">Risk</th>
                <th className="py-5 px-8 whitespace-nowrap">Timestamp</th>
                <th className="py-5 px-8 whitespace-nowrap">Status</th>
                <th className="py-5 px-8 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
               {filteredReports.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="py-5 px-8">
                      <div className="w-12 h-12 rounded-xl bg-black/40 flex items-center justify-center border border-white/5 text-emerald-500/40 group-hover:border-emerald-500/20 transition-all overflow-hidden shadow-inner">
                          {/* If you have real image URLs in the DB, replace AlertTriangle with an <img> tag */}
                          <AlertTriangle className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                      </div>
                    </td>
                    <td className="py-5 px-8">
                      <p className="text-xs font-black text-white mb-0.5 whitespace-nowrap uppercase tracking-widest">UID-{r.user_id}</p>
                      <p className="text-[10px] font-bold tracking-widest text-slate-500 opacity-60">CASE-{r.id}</p>
                    </td>
                    <td className="py-5 px-8 text-xs font-extrabold text-slate-300 uppercase tracking-wider">{r.county}</td>
                    <td className="py-5 px-8">
                      <div className="flex items-center gap-2.5">
                         <span className={`w-1.5 h-1.5 rounded-full ${r.disease.toLowerCase().includes('healthy') ? 'bg-slate-600' : 'bg-emerald-500'} shadow-[0_0_8px_rgba(16,185,129,0.4)]`}></span>
                         <span className="text-xs font-black text-white capitalize tracking-tight">{r.disease}</span>
                      </div>
                    </td>
                    <td className="py-5 px-8">
                       <span className={`inline-flex px-2.5 py-1 rounded-lg text-[9px] uppercase font-black tracking-widest border ${severityColor(r.severity)}`}>
                         {r.severity || 'Medium'}
                       </span>
                    </td>
                    <td className="py-5 px-8 text-[11px] font-bold text-slate-400 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 opacity-40 text-emerald-500" /> {formatDate(r.created_at)}
                      </div>
                    </td>
                    <td className="py-5 px-8">
                       <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500/60" /> 
                          <span className="text-[10px] font-black text-emerald-500/60 uppercase tracking-widest">Verified</span>
                       </div>
                    </td>
                    <td className="py-5 px-8 text-right">
                       {/* Integrated your sleek 3-dots action menu */}
                       <TableRowActions report={r} />
                    </td>
                  </tr>
               ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer */}
      <div className="p-6 md:px-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 bg-black/20 backdrop-blur-sm">
         <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Showing {filteredReports.length} Active Records</p>
         <div className="flex items-center gap-3">
            <button className="px-5 py-2 bg-white/5 border border-white/5 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 cursor-not-allowed opacity-50">Prev</button>
            <button className="px-5 py-2 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all">Next</button>
         </div>
      </div>
    </div>
  );
}