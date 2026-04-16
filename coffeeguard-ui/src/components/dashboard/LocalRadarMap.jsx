import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Tooltip, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, MapPin, Search, Loader2, AlertTriangle, Info } from 'lucide-react';
import api from '../../lib/api';
import 'leaflet/dist/leaflet.css';

// Fix for default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// --- Custom Premium Icons ---
const userPinIcon = L.divIcon({
  className: 'custom-user-pin',
  html: `<div class="relative flex items-center justify-center w-6 h-6">
           <div class="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-75"></div>
           <div class="relative bg-emerald-500 border-2 border-white w-4 h-4 rounded-full shadow-[0_0_15px_rgba(16,185,129,0.8)]"></div>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const threatIcon = (severity) => {
  const color = severity === 'High' ? '#ef4444' : severity === 'Medium' ? '#f59e0b' : '#10b981';
  return L.divIcon({
    className: 'custom-threat-pin',
    html: `<div style="background-color: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 15px ${color};"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
};

// Component to dynamically recenter the map when location changes
const MapRecenter = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 12, { duration: 1.5 });
  }, [center, map]);
  return null;
};

export default function LocalRadarMap() {
  const defaultPosition = [-1.2921, 36.8219]; // Nairobi Default
  const [position, setPosition] = useState(defaultPosition); 
  const [reports, setReports] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const markerRef = useRef(null);

  // 1. Fetch nearby reports whenever the pin drops or moves
  useEffect(() => {
    const fetchNearby = async () => {
      setIsScanning(true);
      try {
        // Backend expects lng, lat. Leaflet uses lat, lng.
        const res = await api.get(`/reports/nearby?lng=${position[1]}&lat=${position[0]}&radius=10`);
        setReports(res.data);
      } catch (err) {
        console.error("Failed to fetch radar threats", err);
      } finally {
        setIsScanning(false);
      }
    };
    fetchNearby();
  }, [position]);

  // 2. Drag-and-Drop Pin Handler
  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const { lat, lng } = marker.getLatLng();
          setPosition([lat, lng]);
        }
      },
    }),
    [],
  );

  // 3. HTML5 GPS Geolocation
  const handleGPSLocation = () => {
    setIsSearching(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
          setIsSearching(false);
        },
        (err) => {
          alert("GPS access denied or unavailable. Please use the search bar.");
          setIsSearching(false);
        }
      );
    } else {
      setIsSearching(false);
    }
  };

  // 4. Manual Text Search (OpenStreetMap Free Geocoding)
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery + ' Kenya')}`);
      const data = await res.json();
      
      if (data && data.length > 0) {
        setPosition([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
      } else {
        alert("Location not found. Try a broader search like 'Nyeri' or 'Kiambu'.");
      }
    } catch (err) {
      console.error("Geocoding failed", err);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="w-full mt-12 mb-8 relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Crosshair className="w-8 h-8 text-emerald-400" /> Shamba Threat Radar
          </h2>
          <p className="text-slate-400 font-medium mt-2 max-w-xl text-sm">
            Monitoring a strict 10-kilometer radius around your physical farm location for airborne and soil-borne diseases. Drag the pin to adjust your exact farm boundaries.
          </p>
        </div>
        
        {/* Status Badge */}
        <div className="flex items-center gap-3 bg-[#0d1b12]/80 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-2xl shadow-lg">
           {isScanning ? (
             <><Loader2 className="w-4 h-4 text-emerald-500 animate-spin" /><span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Scanning Area...</span></>
           ) : reports.length > 0 ? (
             <><AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" /><span className="text-xs font-bold text-red-400 uppercase tracking-widest">{reports.length} Threats in 10km</span></>
           ) : (
             <><div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" /><span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Zone Clear</span></>
           )}
        </div>
      </div>

      {/* The Massive Cinematic Map Container */}
      <div className="relative w-full h-[600px] rounded-[2rem] overflow-hidden border border-white/[0.08] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.7)] group bg-[#0a1a0f]">
        
        {/* Floating Search Controls */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[400] w-[90%] max-w-md flex flex-col gap-2">
           <form onSubmit={handleSearch} className="flex relative shadow-2xl">
             <input 
               type="text" 
               placeholder="Enter county, town, or landmark..." 
               className="w-full bg-black/70 backdrop-blur-xl border border-white/20 text-white text-sm font-medium rounded-2xl py-3.5 pl-5 pr-12 focus:outline-none focus:border-emerald-500/50 focus:bg-black/90 transition-all placeholder:text-slate-500"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
             <button type="submit" disabled={isSearching} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white transition-colors">
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
             </button>
           </form>
           <button 
             onClick={handleGPSLocation} 
             className="flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-extrabold uppercase tracking-widest py-2 rounded-xl backdrop-blur-md transition-all shadow-lg"
            >
             <MapPin className="w-3.5 h-3.5" /> Use My Exact GPS Device Location
           </button>
        </div>

        {/* Map Engine */}
        <MapContainer 
          center={position} 
          zoom={12} 
          zoomControl={false}
          scrollWheelZoom={false} // Prevents accidental page scrolling
          className="w-full h-full z-0"
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          />
          
          <MapRecenter center={position} />

          {/* 10km Threat Radius Circle */}
          <Circle 
            center={position} 
            radius={10000} // 10,000 meters = 10km
            pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.05, weight: 1, dashArray: '4 8' }} 
          />

          {/* User's Draggable Farm Pin */}
          <Marker 
            position={position} 
            draggable={true} 
            eventHandlers={eventHandlers} 
            ref={markerRef}
            icon={userPinIcon}
          >
            <Tooltip direction="top" offset={[0, -15]} permanent className="bg-transparent border-0 shadow-none text-white font-bold text-xs drop-shadow-md">
              <div className="bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-emerald-400 flex items-center gap-2">
                Your Shamba <span className="text-[9px] text-slate-400 uppercase">(Drag to move)</span>
              </div>
            </Tooltip>
          </Marker>

          {/* Plotting the active nearby threats */}
          {reports.map((report) => (
             <Marker
                key={report.id}
                position={[report.location.coordinates[1], report.location.coordinates[0]]} 
                icon={threatIcon(report.severity)}
             >
                <Tooltip direction="top" offset={[0, -10]} opacity={1} className="bg-black/95 border border-white/10 text-white rounded-xl p-3 backdrop-blur-md">
                   <div className="text-left">
                     <p className="font-black text-sm mb-0.5 text-black">{report.disease}</p>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 border-b border-white/10 pb-2">
                       {new Date(report.created_at).toLocaleDateString()}
                     </p>
                     <div className="flex justify-between items-center gap-6">
                        <div>
                          <p className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">Severity</p>
                          <p className={report.severity === 'High' ? 'text-red-400 font-bold text-xs' : 'text-amber-400 font-bold text-xs'}>{report.severity}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">AI Confidence</p>
                          <p className="text-gray-500 font-bold text-xs">{(report.confidence).toFixed(1)}%</p>
                        </div>
                     </div>
                   </div>
                </Tooltip>
             </Marker>
          ))}
        </MapContainer>
        
        {/* Corner Information */}
        <div className="absolute bottom-4 left-4 z-[400] bg-black/60 backdrop-blur-md border border-white/10 p-3 rounded-xl flex items-start gap-3 max-w-xs pointer-events-none">
           <Info className="w-5 h-5 text-slate-400 shrink-0" />
           <p className="text-[10px] text-slate-300 font-medium leading-relaxed">
             The glowing dotted boundary represents a <strong className="text-white">10km isolation zone</strong>. Diseases detected within this perimeter pose a high risk of cross-contamination via wind or shared farm equipment.
           </p>
        </div>
      </div>
    </div>
  );
}