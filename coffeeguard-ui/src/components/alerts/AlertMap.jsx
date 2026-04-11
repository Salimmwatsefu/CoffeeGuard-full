import React, { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import { Map, AlertTriangle, Activity, Leaf } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

const COUNTY_COORDS = {
  'Nyeri': [-0.4167, 36.9500],
  'Kirinyaga': [-0.5000, 37.2833],
  "Murang'a": [-0.7167, 37.1500],
  'Kiambu': [-1.1667, 36.8333],
  'Meru': [0.0500, 37.6500],
  'Embu': [-0.5333, 37.4500],
  'Nakuru': [-0.3000, 36.0667],
  'Bungoma': [0.5667, 34.5667],
  'Kisii': [-0.6833, 34.7667],
  'Machakos': [-1.5167, 37.2667],
  'Nairobi': [-1.2921, 36.8219]
};

const premiumCardStyle = "bg-[#0d1b12]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-3xl relative overflow-hidden";

export default function AlertMap({ reports = [], highRiskCount, topDisease, totalReports }) {
  const mapCenter = [-0.1, 37.0]; 

  const mapData = useMemo(() => {
    if (!reports.length) return [];
    
    const aggregated = {};
    reports.forEach(r => {
      const c = r.county || 'Unknown';
      if (!aggregated[c]) aggregated[c] = { count: 0, highCount: 0 };
      aggregated[c].count++;
      if (r.severity === 'High') aggregated[c].highCount++;
    });

    return Object.entries(aggregated).map(([name, data]) => {
      const coords = COUNTY_COORDS[name] || mapCenter; 
      const isCritical = data.highCount > 0;
      const isWarning = data.count > 2;
      
      return {
        name,
        lat: coords[0],
        lng: coords[1],
        cases: data.count,
        highCases: data.highCount,
        color: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981',
        radius: Math.min((data.count * 3) + 10, 30)
      };
    });
  }, [reports]);

  return (
    <div className="flex flex-col h-full space-y-5">
      <div className="flex items-center mb-1">
        <h3 className="text-xl font-extrabold text-white flex items-center gap-3">
           <div className="bg-emerald-500/10 border border-emerald-500/30 p-2.5 rounded-xl text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
             <Map className="w-5 h-5" />
           </div>
           Regional Risk Map
        </h3>
      </div>

      <div className={`${premiumCardStyle} p-4 flex-col flex flex-1`}>
        {/* Map Canvas */}
        <div className="relative w-full rounded-2xl overflow-hidden mb-6 flex-1 min-h-[400px] border border-white/5 shadow-inner bg-[#050a07] z-0">
           <MapContainer 
             center={mapCenter} 
             zoom={6} 
             zoomControl={true}
             scrollWheelZoom={false}
             className="w-full h-full"
           >
             <TileLayer
               url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
               attribution='&copy; <a href="https://carto.com/">CARTO</a>'
             />
             {mapData.map((spot) => (
               <CircleMarker
                 key={spot.name}
                 center={[spot.lat, spot.lng]}
                 pathOptions={{ color: spot.color, fillColor: spot.color, fillOpacity: 0.5, weight: 2 }}
                 radius={spot.radius}
               >
                 <Tooltip direction="top" offset={[0, -10]} opacity={1} className="bg-black/90 border border-white/10 text-white rounded-lg p-2 backdrop-blur-md">
                   <div className="text-center">
                     <p className="font-extrabold text-sm mb-0.5">{spot.name}</p>
                     <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                       {spot.cases} Reports
                     </p>
                     {spot.highCases > 0 && (
                       <p className="text-[10px] font-bold uppercase tracking-wider text-red-400 mt-1">
                         {spot.highCases} Critical
                       </p>
                     )}
                   </div>
                 </Tooltip>
               </CircleMarker>
             ))}
           </MapContainer>

            {/* Outbreak Density Legend */}
            <div className="absolute bottom-5 left-5 bg-[#050a07]/90 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-2xl z-[400]">
               <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3">Severity Legend</p>
               <div className="flex flex-col gap-3">
                 <div className="flex items-center gap-3">
                   <div className="relative flex items-center justify-center">
                      <span className="absolute w-4 h-4 rounded-full bg-red-500/30 animate-pulse"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 relative z-10 border border-red-900 shadow-[0_0_10px_rgba(239,68,68,0.5)]"></span>
                   </div>
                   <span className="text-[11px] font-bold text-white">High Risk Area</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-amber-900 ml-[3px] shadow-[0_0_10px_rgba(245,158,11,0.3)]"></span>
                   <span className="text-[11px] font-semibold text-slate-300">Moderate Spread</span>
                 </div>
                 <div className="flex items-center gap-3">
                   <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-emerald-900 ml-[3px] shadow-[0_0_10px_rgba(16,185,129,0.3)]"></span>
                   <span className="text-[11px] font-semibold text-slate-300">Isolated Cases</span>
                 </div>
               </div>
            </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
           <div className="flex items-center gap-4 bg-red-500/10 rounded-2xl p-4 border border-red-500/20 shadow-inner">
             <div className="text-red-400 bg-red-500/20 p-2.5 rounded-xl border border-red-500/30">
               <AlertTriangle className="w-5 h-5" />
             </div>
             <div>
               <p className="text-[9px] font-bold text-red-200/70 uppercase tracking-[0.15em] mb-1">High Risk Zones</p>
               <h4 className="text-xl font-black text-white leading-none drop-shadow-md">{highRiskCount}</h4>
             </div>
           </div>

           <div className="flex items-center gap-4 bg-emerald-500/10 rounded-2xl p-4 border border-emerald-500/20 shadow-inner">
             <div className="text-emerald-400 bg-emerald-500/20 p-2.5 rounded-xl border border-emerald-500/30">
               <Leaf className="w-5 h-5" />
             </div>
             <div>
               <p className="text-[9px] font-bold text-emerald-200/70 uppercase tracking-[0.15em] mb-1">Top Disease</p>
               <h4 className="text-sm font-bold text-white leading-tight capitalize truncate w-full">{topDisease}</h4>
             </div>
           </div>

           <div className="flex items-center gap-4 bg-white/5 rounded-2xl p-4 border border-white/10 shadow-inner">
             <div className="text-slate-300 bg-white/10 p-2.5 rounded-xl border border-white/10">
               <Activity className="w-5 h-5" />
             </div>
             <div>
               <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em] mb-1">Total Scans</p>
               <h4 className="text-xl font-bold text-white leading-tight drop-shadow-md">{totalReports}</h4>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
}