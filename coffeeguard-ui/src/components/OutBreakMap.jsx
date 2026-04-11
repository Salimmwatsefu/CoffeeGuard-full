import React, { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import { Maximize2, Minimize2, AlertTriangle } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Base coordinates to map your database 'county' strings to physical map locations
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

export default function OutbreakMap({ reports = [], isExpanded, onToggleExpand }) {
  const mapCenter = [-0.1, 37.0]; 
  const defaultZoom = isExpanded ? 7 : 6;

  // Process REAL API data: Group by county, count totals, and determine visual weight
  const mapData = useMemo(() => {
    if (!reports.length) return [];
    
    const aggregated = {};
    reports.forEach(report => {
      const county = report.county || 'Unknown';
      if (!aggregated[county]) aggregated[county] = { total: 0, highCases: 0 };
      
      aggregated[county].total += 1;
      if (report.severity === 'High') aggregated[county].highCases += 1;
    });

    return Object.entries(aggregated).map(([name, data]) => {
      const coords = COUNTY_COORDS[name] || mapCenter; 
      // Determine severity weight purely based on real DB data
      const isCritical = data.highCases > 5; // Example threshold
      const isWarning = data.highCases > 0 || data.total > 10;
      
      return {
        name,
        lat: coords[0],
        lng: coords[1],
        cases: data.total,
        highCases: data.highCases,
        color: isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981',
        radius: isExpanded ? Math.min((data.total * 2) + 15, 40) : Math.min((data.total * 1.5) + 8, 20)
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

      {mapData.map((spot) => (
        <CircleMarker
          key={spot.name}
          center={[spot.lat, spot.lng]}
          pathOptions={{ color: spot.color, fillColor: spot.color, fillOpacity: 0.4, weight: 1 }}
          radius={spot.radius}
        >
          <Tooltip direction="top" offset={[0, -10]} opacity={1} className="bg-black/90 border border-white/10 text-white rounded-lg p-2 backdrop-blur-md">
            <div className="text-center">
              <p className="font-extrabold text-sm mb-0.5">{spot.name}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {spot.cases} Total Scans
              </p>
              {spot.highCases > 0 && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-400 mt-1">
                  {spot.highCases} High Severity
                </p>
              )}
            </div>
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );

  return (
    <>
      {!isExpanded && (
        <div className="relative w-full h-full rounded-xl overflow-hidden group">
          <MapContent />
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
                <AlertTriangle className="w-6 h-6 text-emerald-500" /> Live Outbreak Map
              </h2>
              <p className="text-slate-400 text-sm font-medium mt-1">Real-time geospatial tracking of coffee leaf diseases across Kenya.</p>
            </div>
            <button onClick={onToggleExpand} className="bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl text-white transition-colors">
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex-1 rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative">
             <MapContent />
             <div className="absolute bottom-6 right-6 z-[400] bg-black/80 backdrop-blur-md border border-white/10 p-4 rounded-xl flex flex-col gap-3">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Severity</h4>
                {[{ label: 'High Alert', color: 'bg-red-500' }, { label: 'Moderate', color: 'bg-amber-500' }, { label: 'Low/Healthy', color: 'bg-emerald-500' }].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${item.color} shadow-[0_0_10px_rgba(0,0,0,0.5)]`} />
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