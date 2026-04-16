import React, { useRef, useEffect, useState } from 'react';
import {
  Camera, ShieldAlert, ArrowUpRight, TrendingUp, ChevronRight,
  CheckCircle2, Clock, MapPin, AlertTriangle, CloudRain, Sun, Cloud, CloudLightning,
  Loader2, Sparkles, Share2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import OutbreakMap from '../OutBreakMap';
import LocalRadarMap from './LocalRadarMap';

// Premium Card Wrapper Style to ensure uniform elevation and glass effect
const cardStyle = "bg-[#0d1b12]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-2xl relative overflow-hidden";

export default function DashboardHome({ onUploadImage, onViewHistory, onViewReport }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [allReports, setAllReports]             = useState([]);
  const [recentReports, setRecentReports]       = useState([]);
  const [userReports, setUserReports]           = useState([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [userCount, setUserCount]               = useState(1);
  const [latestAnalysis, setLatestAnalysis]     = useState(null);
  const [copiedLink, setCopiedLink]             = useState(false);
  const [isMapExpanded, setIsMapExpanded]       = useState(false);

  // Real Weather State
  const [weather, setWeather]                   = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);

  useEffect(() => {
    // 1. Fetch DB Reports
    const fetchReports = async () => {
      try {
        const [globalRes, countRes, userReportsRes] = await Promise.all([
          api.get('/reports/all'),
          api.get('/user/count'),
          api.get('/reports/user'),
        ]);
        setAllReports(globalRes.data);
        setRecentReports(globalRes.data.slice(0, 3));
        setUserCount(countRes.data?.count || 1);
        if (userReportsRes.data?.length > 0) {
          const sorted = [...userReportsRes.data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
          setUserReports(sorted);
          setLatestAnalysis(sorted[0]);
        }
      } catch (e) {
        console.error('Failed to fetch reports', e);
      } finally {
        setIsLoadingReports(false);
      }
    };

    // 2. Fetch Real Weather (Open-Meteo - Free, No Auth)
    const fetchWeather = async () => {
      try {
        // Defaulting to Nairobi, Kenya coordinates
        const lat = -1.2921;
        const lon = 36.8219;
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();
        
        const code = data.current_weather.weathercode;
        const temp = Math.round(data.current_weather.temperature);
        
        let condition = "Clear";
        let suitable = true;
        let Icon = Sun;

        // WMO Weather interpretation
        if (code >= 1 && code <= 3) { condition = "Partly Cloudy"; Icon = Cloud; }
        if (code >= 45 && code <= 48) { condition = "Foggy"; Icon = Cloud; }
        if (code >= 51 && code <= 67) { condition = "Rain / Drizzle"; suitable = false; Icon = CloudRain; }
        if (code >= 71 && code <= 77) { condition = "Snow"; suitable = false; Icon = CloudRain; }
        if (code >= 80 && code <= 99) { condition = "Heavy Storm"; suitable = false; Icon = CloudLightning; }

        setWeather({ temp, condition, suitable, Icon });
      } catch (e) {
        console.error("Falling back to default weather", e);
        // Graceful offline/error fallback
        setWeather({ temp: 24, condition: "Partly Cloudy", suitable: true, Icon: Cloud });
      } finally {
        setIsLoadingWeather(false);
      }
    };

    fetchReports();
    fetchWeather();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) onUploadImage(e.target.files[0]);
  };

  const triggerInput = () => fileInputRef.current?.click();

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? 'Recent' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getUserName = () => (user?.email ? user.email.split('@')[0] : 'Farmer');

  const getMockImage = (disease) => {
    if (!disease) return '/infected_leaf.png';
    const l = disease.toLowerCase();
    if (l.includes('rust'))    return '/infected_leaf.png';
    if (l.includes('berry'))   return '/coffee_berry_disease.png';
    if (l.includes('healthy')) return 'https://images.unsplash.com/photo-1596489816654-e04f05fa3ccf?q=80&w=400&auto=format&fit=crop';
    return '/cercospora.png';
  };

  const handleShare = async () => {
    if (!latestAnalysis) return;
    const shareData = {
      title: 'CoffeeGuard Disease Alert',
      text: `CoffeeGuard Alert: Detected ${latestAnalysis.disease} (${latestAnalysis.severity} severity, ${latestAnalysis.confidence}% confidence) in ${latestAnalysis.county}.`,
      url: window.location.href,
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch {}
    } else {
      navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const severityColor = (sev) => {
    if (sev === 'High')   return 'bg-red-500/10 text-red-400 border border-red-500/20';
    if (sev === 'Medium') return 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
    return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
  };

  return (
    <div className="space-y-8 pt-4 fade-in flex flex-col">
      <input type="file" accept="image/jpeg,image/png" className="hidden" ref={fileInputRef} onChange={handleFileChange} />

      {/* Greeting */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.15em] uppercase text-emerald-500/80 mb-2">Dashboard</p>
          <h1 className="text-4xl font-extrabold text-white tracking-tight leading-none mb-2">Jambo, {getUserName()}</h1>
          <p className="text-slate-300 text-sm font-medium">Stay updated on coffee health across your region.</p>
        </div>

        <button onClick={() => navigate('/admin')} className="flex items-center gap-3 bg-[#0d1b12]/80 backdrop-blur-xl border border-white/10 hover:border-emerald-500/40 transition-all duration-200 px-4 py-2.5 rounded-full cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_10px_20px_-10px_rgba(0,0,0,0.5)]">
          <div className="flex -space-x-2">
            <div className="w-7 h-7 rounded-full bg-slate-600 border-2 border-[#0a140d]" />
            <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-[#0a140d]" />
            <div className="w-7 h-7 rounded-full bg-slate-400 border-2 border-[#0a140d]" />
          </div>
          <span className="flex items-center gap-2 text-sm text-slate-200 font-bold">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
            </span>
            +{userCount} farmers active
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">

          {/* Diagnose Card - High Elevation */}
          <div className={`${cardStyle} group cursor-pointer`} onClick={triggerInput}>
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(16,185,129,1) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.15),_transparent_60%)] pointer-events-none" />

            <div className="relative z-10 flex flex-col items-center justify-center text-center py-12 px-8">
              <div className="relative mb-6">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform duration-300 shadow-[0_0_30px_rgba(16,185,129,0.15)]">
                  <Camera className="w-7 h-7" />
                </div>
                <div className="absolute inset-0 rounded-2xl ring-1 ring-emerald-500/20 scale-110 group-hover:scale-125 transition-transform duration-500 opacity-60" />
              </div>
              <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Analyze Your Coffee Plant</h2>
              <p className="text-emerald-100/70 max-w-sm mx-auto mb-8 text-sm leading-relaxed font-medium">Take a clear photo of the affected coffee leaf for instant AI disease detection and a treatment plan.</p>
              <button className="bg-emerald-500 hover:bg-emerald-400 active:scale-[0.97] text-[#021a0c] font-bold py-3 px-8 rounded-xl flex items-center gap-2 transition-all duration-200 shadow-[0_10px_20px_rgba(16,185,129,0.2)] text-sm tracking-wide" onClick={(e) => { e.stopPropagation(); triggerInput(); }}>
                <ArrowUpRight className="w-4 h-4" /> Select Image
              </button>
              <p className="mt-4 text-[11px] text-emerald-500/60 font-semibold tracking-widest uppercase">JPG · PNG</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em]">
              <span className="w-1 h-4 bg-emerald-500 rounded-full" /> Latest Analysis
            </h3>
            <button onClick={onViewHistory} className="text-xs font-bold text-emerald-500/80 hover:text-emerald-400 uppercase tracking-widest transition-colors">
              Full History →
            </button>
          </div>

          {!latestAnalysis ? (
            <div className={`${cardStyle} p-10 flex flex-col items-center justify-center text-center gap-3 border-dashed`}>
              <Sparkles className="w-9 h-9 text-emerald-500/40" />
              <h4 className="text-base font-extrabold text-white">No Scans Yet</h4>
              <p className="text-sm text-slate-300 font-medium max-w-xs leading-relaxed">You haven't scanned any leaves with CoffeeGuard AI.</p>
              <button onClick={triggerInput} className="mt-2 text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-5 py-2.5 rounded-lg text-emerald-400 transition-colors tracking-wider uppercase">
                Start First Scan
              </button>
            </div>
          ) : (
            <>
              <div className={`${cardStyle} flex p-0`}>
                <div className="w-40 flex-shrink-0 relative overflow-hidden bg-black/60 border-r border-white/5">
                  <img src={getMockImage(latestAnalysis.disease)} alt="Disease" className="object-cover w-full h-full min-h-[168px]" />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0d1b12]/90 pointer-events-none" />
                  {latestAnalysis.severity !== 'Low' && (
                    <div className={`absolute top-3 left-3 text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 backdrop-blur-sm shadow-md ${latestAnalysis.severity === 'High' ? 'bg-red-500/90 text-white' : 'bg-amber-500/90 text-black'}`}>
                      <ShieldAlert className="w-2.5 h-2.5" />
                      {latestAnalysis.severity}
                    </div>
                  )}
                </div>
                <div className="flex flex-col flex-1 justify-between py-5 px-5 pr-6">
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <p className="text-[10px] font-black text-emerald-500 mb-1.5 uppercase tracking-[0.12em]">Latest Detection</p>
                        <h4 className="text-2xl font-extrabold text-white capitalize leading-tight tracking-tight">{latestAnalysis.disease}</h4>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Confidence</p>
                        <p className="text-2xl font-extrabold text-emerald-400 leading-none">{latestAnalysis.confidence}%</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3 text-xs text-slate-300 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-emerald-500" /> {formatDate(latestAnalysis.created_at)}
                      <span className="text-slate-600">·</span>
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" /> {latestAnalysis.county}
                    </div>
                  </div>
                  <div className="flex gap-3 mt-5">
                    <button onClick={() => onViewReport(latestAnalysis)} className="flex-1 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-[#021a0c] font-bold py-2.5 rounded-xl transition-all duration-200 text-xs tracking-wider uppercase shadow-[0_5px_15px_rgba(16,185,129,0.15)]">
                      Full Report
                    </button>
                    <button onClick={handleShare} className="flex-[0.6] bg-white/5 border border-white/10 hover:border-emerald-500/40 hover:bg-white/10 text-slate-200 font-bold py-2.5 rounded-xl transition-all duration-200 text-xs tracking-wider uppercase flex items-center justify-center gap-2">
                      {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                      {copiedLink ? 'Copied' : 'Share'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`${cardStyle} p-5`}>
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-emerald-500/40 via-emerald-400/20 to-transparent" />
                  <h4 className="flex items-center gap-2 font-bold text-white text-sm mb-1"><TrendingUp className="w-4 h-4 text-emerald-400 flex-shrink-0" /> AI Recommendation</h4>
                  <p className="text-[11px] text-slate-400 mb-4 font-bold uppercase tracking-wider">For {latestAnalysis.disease}</p>
                  <div className="bg-[#050a07]/60 rounded-xl p-4 border border-emerald-900/30 relative overflow-hidden shadow-inner">
                    <div className="absolute -right-3 -bottom-3 opacity-[0.03]"><CheckCircle2 className="w-20 h-20" /></div>
                    <div className="flex items-start gap-3 relative z-10">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0 mt-0.5"><CheckCircle2 className="w-3.5 h-3.5" /></div>
                      <p className="text-xs text-slate-200 leading-relaxed font-medium line-clamp-4">{latestAnalysis.treatment}</p>
                    </div>
                  </div>
                </div>

                <div className={`${cardStyle} p-5 flex flex-col`}>
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-emerald-500/40 via-emerald-400/20 to-transparent" />
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="flex items-center gap-2 font-bold text-white text-sm"><Clock className="w-4 h-4 text-emerald-400" /> Previous Scans</h4>
                    <button onClick={onViewHistory} className="text-[10px] font-bold text-emerald-500/80 hover:text-emerald-400 uppercase tracking-widest transition-colors">View All →</button>
                  </div>
                  <div className="space-y-1 flex-1">
                    {userReports.slice(1, 4).map((report) => (
                      <div key={report.id} onClick={() => onViewReport(report)} className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition-colors group">
                        <div className="flex items-center gap-3">
                          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${report.severity === 'High' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                          <p className="text-xs font-bold text-slate-300 capitalize group-hover:text-white transition-colors">{report.disease}</p>
                        </div>
                        <span className="text-[11px] text-slate-400 font-medium">{formatDate(report.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="bg-amber-950/40 backdrop-blur-xl border border-amber-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-2xl p-5 flex items-start gap-4">
            <div className="text-amber-500 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 mt-0.5 flex-shrink-0"><AlertTriangle className="w-4 h-4" /></div>
            <div>
              <h5 className="text-amber-400 font-extrabold text-sm mb-1 tracking-wide">Early Morning Scanning Tip</h5>
              <p className="text-amber-200/80 text-xs leading-relaxed font-medium">The AI works best in natural daylight. For 100% accuracy, take photos between <span className="text-amber-300/90 font-bold">7:00 AM – 10:00 AM</span> before the sun gets too harsh.</p>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em]"><span className="w-1 h-4 bg-emerald-500 rounded-full" /> Quick Actions</h3>

          <button onClick={triggerInput} className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] transition-all duration-200 text-[#021a0c] rounded-2xl p-5 flex items-center justify-between group shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_10px_20px_-5px_rgba(16,185,129,0.3)]">
            <div className="flex items-center gap-4">
              <div className="bg-black/10 p-2.5 rounded-xl"><Camera className="w-5 h-5" /></div>
              <div className="text-left">
                <h4 className="font-extrabold text-base leading-none mb-1">New Scan</h4>
                <p className="text-[#021a0c]/80 font-bold text-[10px] uppercase tracking-widest">Analyze leaf now</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          </button>

          <button onClick={() => navigate('/alerts')} className={`${cardStyle} w-full p-5 flex items-center justify-between group hover:bg-[#122619]/90 hover:border-emerald-500/40 transition-all duration-200 text-white`}>
            <div className="flex items-center gap-4">
              <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl border border-emerald-500/20"><ShieldAlert className="w-5 h-5" /></div>
              <div className="text-left">
                <h4 className="font-extrabold text-base leading-none mb-1">Live Alerts</h4>
                <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Global DB reports</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
          </button>

          <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em] pt-2"><span className="w-1 h-4 bg-emerald-500 rounded-full" /> Regional DB Heatmap</h3>

          <div className={`${cardStyle}`}>
            <div className="flex justify-between items-center px-4 pt-4 pb-2.5">
              <h4 className="font-bold text-white flex items-center gap-2 text-xs uppercase tracking-wider"><MapPin className="w-3.5 h-3.5 text-emerald-400" /> Kenya Outbreak Map</h4>
              <span className="bg-red-500/10 text-red-400 text-[9px] font-black px-2.5 py-1 rounded-full uppercase tracking-widest border border-red-500/20 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> Live</span>
            </div>
            <div className="mx-3 mb-3 rounded-xl overflow-hidden border border-white/10 relative" style={{ height: 220 }}>
              <OutbreakMap reports={allReports} isExpanded={isMapExpanded} onToggleExpand={() => setIsMapExpanded(!isMapExpanded)} />
            </div>
          </div>

          <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em] pt-2"><span className="w-1 h-4 bg-emerald-500 rounded-full" /> Recent Nearby Reports</h3>

          <div className={`${cardStyle} divide-y divide-white/5`}>
            {isLoadingReports ? (
              <div className="p-8 flex justify-center text-emerald-600"><Loader2 className="w-5 h-5 animate-spin" /></div>
            ) : recentReports.length > 0 ? (
              recentReports.map((report, idx) => (
                <div key={report.id || idx} onClick={() => navigate('/alerts')} className={`px-4 py-3.5 flex justify-between items-center transition-colors cursor-pointer relative overflow-hidden group hover:bg-white/5`}>
                  {report.severity === 'High' && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-red-500" />}
                  <div className={report.severity === 'High' ? 'pl-3' : ''}>
                    <h5 className="text-white font-bold text-sm mb-0.5 capitalize flex items-center gap-2">
                      {report.disease} {report.severity === 'High' && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />}
                    </h5>
                    <p className="text-[11px] text-slate-400 font-medium">{report.county} · {formatDate(report.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${severityColor(report.severity)}`}>{report.severity}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-emerald-500 transition-colors" />
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-slate-400 text-xs font-medium">No recent reports found.</div>
            )}
          </div>

          {/* Real Weather Widget */}
          <div className={`${cardStyle} p-5 flex items-center justify-between`}>
            <div className="absolute right-0 top-0 bottom-0 w-2/3 bg-[radial-gradient(ellipse_at_right,_rgba(16,185,129,0.1),_transparent_70%)] pointer-events-none" />
            <div className="flex items-center gap-4 relative z-10">
              {isLoadingWeather ? (
                <Loader2 className="w-8 h-8 text-emerald-500/50 animate-spin" />
              ) : (
                weather?.Icon && <weather.Icon className="w-9 h-9 text-emerald-400/90" />
              )}
              <div>
                <h4 className="text-3xl font-extrabold text-white tracking-tight leading-none">
                  {isLoadingWeather ? "--" : `${weather?.temp}°C`}
                </h4>
                <p className="text-xs text-slate-300 font-bold mt-1">
                  {isLoadingWeather ? "Loading..." : weather?.condition}
                </p>
              </div>
            </div>
            <div className="relative z-10 text-right bg-black/40 px-3 py-2 rounded-xl border border-white/5 shadow-inner">
              <p className="text-[9px] font-bold tracking-[0.12em] uppercase text-slate-400 mb-1">Spray Conditions</p>
              {!isLoadingWeather && (
                <p className={`text-[10px] font-extrabold uppercase tracking-widest ${weather?.suitable ? 'text-emerald-400' : 'text-red-400'}`}>
                  {weather?.suitable ? "Suitable" : "Not Suitable"}
                </p>
              )}
            </div>
          </div>

        </div>
      </div>

      
    </div>
  );
}