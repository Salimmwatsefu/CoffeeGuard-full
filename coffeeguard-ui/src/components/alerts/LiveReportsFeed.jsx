import React from 'react';
import { List, Clock, MapPin, ChevronRight, ShieldAlert } from 'lucide-react';

export default function LiveReportsFeed({ reports = [], onViewReport }) {

  const getRiskColors = (risk) => {
    switch(risk) {
      case 'High': return { badge: 'bg-red-500/20 border-red-500/50 text-red-400', overlay: 'from-red-600/20' };
      case 'Medium': return { badge: 'bg-amber-500/20 border-amber-500/50 text-amber-400', overlay: 'from-amber-600/20' };
      case 'Low': return { badge: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400', overlay: 'from-emerald-600/20' };
      default: return { badge: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400', overlay: 'from-emerald-600/20' };
    }
  };

  const getMockImage = (disease) => {
    if (!disease) return '/infected_leaf.png';
    const lower = disease.toLowerCase();
    if (lower.includes('rust')) return '/infected_leaf.png';
    if (lower.includes('berry')) return '/coffee_berry_disease.png';
    if (lower.includes('healthy')) return 'https://images.unsplash.com/photo-1596489816654-e04f05fa3ccf?q=80&w=400&auto=format&fit=crop';
    return '/cercospora.png';
  };

  const formatTimeAgo = (dateString) => {
    const diffMs = new Date() - new Date(dateString);
    if (isNaN(diffMs)) return 'Recently';
    const diffHrs = Math.floor(diffMs / 3600000);
    if (diffHrs === 0) return 'Just now';
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${Math.floor(diffHrs / 24)}d ago`;
  };

  return (
    <div className="flex flex-col h-full space-y-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-xl font-extrabold text-white flex items-center gap-3">
           <div className="bg-emerald-500/10 border border-emerald-500/30 p-2.5 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
             <List className="w-5 h-5" />
           </div>
           Live Global Feed
        </h3>
        <span className="text-[10px] uppercase tracking-[0.15em] font-extrabold text-emerald-500 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
          {reports.length > 0 ? `${reports.length} Active` : 'No Alerts'}
        </span>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar pb-10">
        {reports.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-20 bg-[#0d1b12]/50 border border-dashed border-white/10 rounded-3xl">
                <ShieldAlert className="w-12 h-12 text-emerald-500/30 mb-3" />
                <p className="font-bold text-slate-400 text-sm tracking-widest uppercase">No reports match filter</p>
             </div>
        ) : (
          reports.map((report) => {
            const riskValue = report.severity || 'Medium';
            const colors = getRiskColors(riskValue);
            return (
              <div 
                key={report.id} 
                onClick={() => onViewReport(report)}
                className="bg-[#0d1b12]/80 backdrop-blur-xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_15px_20px_-10px_rgba(0,0,0,0.5)] rounded-2xl overflow-hidden flex h-40 group hover:border-emerald-500/40 transition-all duration-300 cursor-pointer relative"
              >
                {/* Image Section */}
                <div className="w-32 sm:w-40 relative flex-shrink-0 bg-[#050a07] border-r border-white/5">
                  <div className="absolute inset-0 bg-black/20 z-10"></div>
                  <img src={getMockImage(report.disease)} alt={report.disease} crossOrigin="anonymous" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90" />
                  <div className={`absolute top-3 left-3 ${colors.badge} border text-[9px] uppercase font-black px-2.5 py-1 rounded-md shadow-lg z-20 backdrop-blur-md tracking-widest`}>
                    {riskValue}
                  </div>
                </div>

                {/* Details Section */}
                <div className="flex-1 p-5 flex flex-col justify-between relative overflow-hidden">
                  {/* Subtle Glow */}
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl ${colors.overlay} to-transparent rounded-full blur-3xl opacity-40 -mr-10 -mt-10 pointer-events-none transition-opacity group-hover:opacity-80`}></div>
                  
                  <div className="relative z-10 w-full flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 mb-2 bg-black/40 inline-flex px-2.5 py-1 rounded-md border border-white/5 tracking-widest uppercase">
                        <Clock className="w-3 h-3" />
                        {formatTimeAgo(report.created_at)}
                      </div>
                      <h4 className="text-xl font-extrabold text-white leading-tight mb-1.5 capitalize drop-shadow-md">{report.disease}</h4>
                      <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                        {report.county} Region
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 flex items-end justify-between mt-auto">
                     <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest">
                       <span className="text-emerald-400 text-sm mr-1">{report.confidence}%</span> Conf.
                     </p>
                     <button className="text-[10px] font-black text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg hover:bg-emerald-500 hover:text-[#050a07] flex items-center gap-1 transition-all uppercase tracking-widest">
                       Details <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                     </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}