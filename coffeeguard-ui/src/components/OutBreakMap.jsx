import React, { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import { Maximize2, Minimize2, Activity, ShieldAlert } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Central geographic anchors for the abstracted heat zones
const REGIONAL_ANCHORS = {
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

export default function OutbreakMap({ reports = [], isExpanded, onToggleExpand }) {
  const mapCenter = [-0.1, 37.0]; 
  const defaultZoom = isExpanded ? 7 : 6;

  // Process data: Group by county to abstract exact coordinates (Privacy-Safe)
  const heatZones = useMemo(() => {
    if (!reports.length) return [];
    
    const aggregated = {};
    reports.forEach(report => {
      const county = report.county || 'Unknown';
      if (!REGIONAL_ANCHORS[county]) return; // Skip if we don't have a regional anchor

      if (!aggregated[county]) {
        aggregated[county] = { total: 0, highCases: 0, diseases: new Set() };
      }
      
      aggregated[county].total += 1;
      aggregated[county].diseases.add(report.disease);
      if (report.severity === 'High') aggregated[county].highCases += 1;
    });

    return Object.entries(aggregated).map(([name, data]) => {
      const coords = REGIONAL_ANCHORS[name];
      // Dynamic radar size based on volume
      const radius = isExpanded ? Math.min(40 + (data.total * 6), 100) : Math.min(25 + (data.total * 4), 60); 
      const color = data.highCases > 0 ? '#ef4444' : '#f59e0b'; // Red if high severity exists, else Amber

      return {
        name,
        lat: coords[0],
        lng: coords[1],
        radius,
        color,
        stats: data,
        diseaseList: Array.from(data.diseases).join(', ')
      };
    });
  }, [reports, isExpanded]);

  const MapContent = () => (
    <MapContainer 
      center={mapCenter} 
      zoom={defaultZoom} 
      zoomControl={isExpanded}
      scrollWheelZoom={isExpanded}
      dragging={isExpanded}
      className="w-full h-full bg-[#0a1a0f] z-0"
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      />

      {heatZones.map((zone) => (
        <CircleMarker
          key={zone.name}
          center={[zone.lat, zone.lng]}
          radius={zone.radius}
          pathOptions={{ 
            color: zone.color, 
            fillColor: zone.color, 
            fillOpacity: 0.15, // Highly transparent radar feel
            weight: 2,
            dashArray: '4 6' // Dotted border line
          }}
        >
          <Tooltip direction="top" offset={[0, -10]} opacity={1} className="bg-black/95 border border-white/10 text-white rounded-xl p-3 backdrop-blur-md">
            <div className="text-left min-w-[140px]">
              <p className="font-extrabold text-sm mb-2 border-b border-white/10 pb-2 flex items-center gap-2">
                 <ShieldAlert className="w-4 h-4 text-emerald-400" /> {zone.name} Zone
              </p>
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs gap-4">
                  <span className="text-slate-400 font-medium">Active Scans</span>
                  <span className="font-bold text-white">{zone.stats.total}</span>
                </div>
                <div className="flex justify-between items-center text-xs gap-4">
                  <span className="text-slate-400 font-medium">Critical</span>
                  <span className="font-bold text-red-400">{zone.stats.highCases}</span>
                </div>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-3 pt-2 border-t border-white/10">
                Detected: <span className="text-emerald-400">{zone.diseaseList}</span>
              </p>
            </div>
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );

  return (
    <>
      {!isExpanded && (
        <div className="relative w-full h-full rounded-xl overflow-hidden group border border-white/10 shadow-lg">
          <MapContent />
          <div className="absolute top-2 left-2 z-[400] pointer-events-none bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10 flex items-center gap-2">
            <Activity className="w-3 h-3 text-emerald-500" />
            <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Regional Radar</span>
          </div>
          <div className="absolute top-2 right-2 z-[400]">
            <button onClick={(e) => { e.stopPropagation(); onToggleExpand(); }} className="bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/10 p-1.5 rounded-lg text-white transition-colors">
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {isExpanded && (
        <div className="fixed inset-0 z-[1000] bg-black/95 backdrop-blur-xl flex flex-col p-4 md:p-8 animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-white flex items-center gap-3 tracking-tight">
                <Activity className="w-6 h-6 text-emerald-500" /> Regional Threat Status
              </h2>
              <p className="text-slate-400 text-sm font-medium mt-1">Abstracted county heatmaps for community awareness.</p>
            </div>
            <button onClick={onToggleExpand} className="bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl text-white transition-colors shadow-lg">
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex-1 rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative">
             <MapContent />
             <div className="absolute bottom-6 right-6 z-[400] bg-black/80 backdrop-blur-md border border-white/10 p-4 rounded-xl flex flex-col gap-3">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Zone Severity</h4>
                {[{ label: 'Critical Outbreak', color: 'bg-red-500 border-red-400' }, { label: 'Moderate Alerts', color: 'bg-amber-500 border-amber-400' }].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${item.color} border-2 border-dotted shadow-[0_0_10px_rgba(0,0,0,0.5)]`} />
                    <span className="text-xs font-semibold text-slate-300">{item.label}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>
      )}
    </>
  );
}