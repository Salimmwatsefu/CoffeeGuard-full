import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const createCustomIcon = (severity) => {
  const color = severity === 'High' ? '#ef4444' : severity === 'Medium' ? '#f59e0b' : '#10b981';
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 10px ${color};"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  });
};

const createClusterCustomIcon = function (cluster) {
  const count = cluster.getChildCount();
  let colorClass = 'bg-emerald-500/80 border-emerald-400 text-white';
  
  if (count > 20) {
    colorClass = 'bg-red-500/90 border-red-400 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)]';
  } else if (count > 5) {
    colorClass = 'bg-amber-500/90 border-amber-400 text-white shadow-[0_0_15px_rgba(245,158,11,0.5)]';
  }

  return L.divIcon({
    html: `<div class="flex items-center justify-center w-full h-full rounded-full border-2 font-black text-xs backdrop-blur-md ${colorClass}">
            ${count}
           </div>`,
    className: 'custom-cluster-icon',
    iconSize: L.point(40, 40, true),
  });
};

export default function AdminMap({ reports = [] }) {
  const defaultCenter = [-0.0236, 37.9062]; // Central Kenya
  
  // Mathematical boundary box for Kenya [NorthWest, SouthEast]
  const kenyaBounds = [
    [5.5, 33.5], 
    [-4.7, 42.0]
  ];

  const validReports = useMemo(() => {
    return reports.filter(r => r.location && r.location.coordinates);
  }, [reports]);

  return (
    <MapContainer 
      center={defaultCenter} 
      zoom={6} 
      minZoom={6} // Prevents zooming out to see the rest of the world
      maxBounds={kenyaBounds} // Traps the map in Kenya
      maxBoundsViscosity={1.0} // Makes it bounce back hard if dragged away
      zoomControl={true}
      scrollWheelZoom={true}
      className="w-full h-full bg-[#0a1a0f] z-0"
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
      />

      <MarkerClusterGroup
        chunkedLoading
        iconCreateFunction={createClusterCustomIcon}
        maxClusterRadius={50}
        spiderfyOnMaxZoom={true}
        
      >
        {validReports.map((report) => (
          <Marker
            key={report.id}
            position={[report.location.coordinates[1], report.location.coordinates[0]]} 
            icon={createCustomIcon(report.severity)}
          >
             <Tooltip direction="top" offset={[0, -10]} opacity={1} className="bg-black/95 border border-white/10 text-white rounded-lg p-3 backdrop-blur-md">
                <div className="text-left ">
                  <p className="font-black text-sm mb-1 text-emerald-400">{report.disease}</p>
                  <p className="text-[11px] font-medium text-slate-600 flex items-center gap-1 mb-2">
                    <MapPin className="w-3 h-3" /> {report.county} County
                  </p>
                  <div className="grid grid-cols-1 gap-4 mt-2 pt-2 border-t border-white/10 text-[10px] font-bold uppercase tracking-widest">
                    <div>
                      <span className="text-slate-500 block mb-0.5">Severity</span>
                      <span className={report.severity === 'High' ? 'text-red-400' : 'text-amber-400'}>
                        {report.severity}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block mb-0.5">Confidence</span>
                      <span className="text-gray-600">{(report.confidence).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </Tooltip>
          </Marker>
        ))}
      </MarkerClusterGroup>
    </MapContainer>
  );
}