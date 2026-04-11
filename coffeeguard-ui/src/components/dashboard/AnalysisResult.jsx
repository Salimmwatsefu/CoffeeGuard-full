import React, { useState, useRef } from 'react';
import { ChevronLeft, Search, ShieldAlert, CheckCircle2, Download, Info, Loader2, Activity } from 'lucide-react';
import api from '../../lib/api';

import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export default function AnalysisResult({ onBack, predictData, reportData, isAnalyzing, imagePreview, isHistoryView }) {
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  
  const reportRef = useRef(null);
  const diseaseName = isHistoryView ? reportData?.disease : (predictData?.prediction?.common_name || "Coffee Leaf Rust");

  // THE DEFINITIVE PDF FIX
  const handleDownloadPDF = () => {
    if (!reportRef.current) return;
    setIsDownloading(true);
    
    // 1. Force the DOM into a safe, vertical, solid-color state
    setIsGeneratingPDF(true);

    // 2. Give the DOM 300ms to safely re-flow into the vertical stack
    setTimeout(async () => {
      try {
        const element = reportRef.current;
        
        // 3. Take the snapshot
        const dataUrl = await toPng(element, {
          quality: 1.0,
          pixelRatio: 2, 
          backgroundColor: '#050a07', 
          style: { margin: '0' }
        });

        // 4. Create a dummy PDF just to measure the image properties
        const tempPdf = new jsPDF({ unit: 'px' });
        const imgProps = tempPdf.getImageProperties(dataUrl);

        // 5. Create the REAL PDF using the EXACT dimensions of the captured image
        // This guarantees absolutely 0 white space at the bottom.
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: [imgProps.width, imgProps.height]
        });

        // 6. Paint the image perfectly edge-to-edge
        pdf.addImage(dataUrl, 'PNG', 0, 0, imgProps.width, imgProps.height);
        pdf.save(`CoffeeGuard-Report-${diseaseName.replace(/\s+/g, '-')}.pdf`);
        
      } catch (error) {
        console.error('Failed to generate PDF:', error);
        alert('Could not generate the PDF. Please try again.');
      } finally {
        // 7. Restore the premium glass UI immediately
        setIsGeneratingPDF(false); 
        setIsDownloading(false);
      }
    }, 300);
  };

  const handleSaveReport = async () => {
    if (!predictData || !predictData.success || isSaved) return;
    setIsSaving(true);
    const mockLocation = { type: "Point", coordinates: [36.95, -0.42] };
    try {
      await api.post('/reports/create', {
        disease: predictData.prediction?.common_name || predictData.prediction?.disease || 'Unknown',
        confidence: predictData.prediction?.confidence || 0,
        symptoms: predictData.diagnosis?.symptoms || 'Unknown symptoms',
        treatment: predictData.diagnosis?.treatment || 'General care',
        county: 'Nyeri',
        severity: predictData.prediction?.severity || 'Medium',
        location: mockLocation
      });
      setIsSaved(true);
    } catch (e) {
      console.error("Failed to save report", e);
    } finally {
      setIsSaving(false);
    }
  };

  if (isAnalyzing) {
    return (
      <div className="flex flex-col items-center justify-center py-32 animate-in fade-in duration-500">
        <div className="w-32 h-32 relative mb-8">
           {imagePreview ? (
             <img src={imagePreview} className="w-full h-full object-cover rounded-3xl opacity-50 shadow-2xl" />
           ) : (
               <div className="w-full h-full bg-[#0a140d] border border-white/10 rounded-3xl opacity-50"></div>
           )}
           <div className="absolute inset-0 border-[3px] border-emerald-500/30 rounded-3xl border-t-emerald-400 animate-spin shadow-[0_0_30px_rgba(16,185,129,0.3)]"></div>
        </div>
        <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Processing Organic Data...</h2>
        <p className="text-emerald-500 font-bold tracking-[0.2em] text-xs animate-pulse uppercase">CoffeeGuard AI Engine Running</p>
      </div>
    );
  }

  if (!isHistoryView && predictData && !predictData.success) {
      return (
          <div className="bg-[#0d1b12]/80 backdrop-blur-2xl border border-red-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-3xl py-20 text-center max-w-lg mx-auto mt-20">
             <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
             <h2 className="text-2xl font-extrabold text-white mb-2 tracking-tight">Analysis Failed</h2>
             <p className="text-slate-400 mb-8 font-medium">{predictData.error || "Unable to contact the AI vision service."}</p>
             <button onClick={onBack} className="bg-white/5 hover:bg-white/10 border border-white/10 px-8 py-3 rounded-xl text-white font-bold transition-all shadow-lg">Try Again</button>
          </div>
      );
  }

  const isHealthy = isHistoryView ? reportData?.disease?.toLowerCase().includes('healthy') : (predictData?.prediction?.disease === 'healthy');
  const scientificName = isHistoryView ? null : (predictData?.prediction?.scientific_name || "");
  const riskLevel = isHistoryView ? (reportData?.severity?.toUpperCase() || "MEDIUM") : (predictData?.prediction?.risk_level || "HIGH");
  const confidence = isHistoryView ? reportData?.confidence : (predictData?.prediction?.confidence || 98.4);
  const symptomsText = isHistoryView ? reportData?.symptoms : (predictData?.diagnosis?.symptoms || "Powdery orange spots on the underside of leaves.");
  const treatmentText = isHistoryView ? reportData?.treatment : (predictData?.diagnosis?.treatment || "Apply copper-based fungicide, prune affected branches.");

  let displayImage = imagePreview;
  if (isHistoryView) {
     const diseaseLower = diseaseName?.toLowerCase() || '';
     if (diseaseLower.includes('rust')) displayImage = '/infected_leaf.png';
     else if (diseaseLower.includes('berry')) displayImage = '/coffee_berry_disease.png';
     else if (diseaseLower.includes('healthy')) displayImage = 'https://images.unsplash.com/photo-1596489816654-e04f05fa3ccf?q=80&w=400&auto=format&fit=crop';
     else displayImage = '/cercospora.png';
  }

  const isHighRisk = riskLevel === 'HIGH' || riskLevel === 'CRITICAL';
  const glowColor = isHighRisk ? 'from-red-600/30' : isHealthy ? 'from-emerald-600/30' : 'from-amber-600/30';
  const badgeStyle = isHighRisk 
    ? 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.15)]' 
    : isHealthy 
    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)]' 
    : 'bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)]';

  // DYNAMIC STYLING:
  // When generating the PDF, we force solid backgrounds and eliminate the flex grid
  const activeCardStyle = isGeneratingPDF 
    ? "bg-[#0d1b12] border border-white/[0.08] rounded-3xl relative overflow-hidden" 
    : "bg-[#0d1b12]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_20px_40px_-10px_rgba(0,0,0,0.5)] rounded-3xl relative overflow-hidden";

  return (
    <div className="space-y-6 fade-in flex flex-col pt-2 animate-in slide-in-from-bottom-8 duration-700 ease-out w-full">
      
      {/* Top Header Controls */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-300 hover:text-white transition-all font-bold text-sm bg-[#0d1b12]/80 backdrop-blur-xl hover:bg-white/10 px-4 py-2.5 rounded-xl border border-white/10 shadow-lg"
        >
          <ChevronLeft className="w-4 h-4" />
          {isHistoryView ? 'Back' : 'Back to Dashboard'}
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-extrabold text-slate-400 bg-black/40 px-3 py-2 rounded-xl border border-white/5 tracking-widest shadow-inner">
            {isHistoryView ? `Date: ${new Date(reportData?.created_at).toLocaleDateString()}` : `Case ID: #CG-${Math.floor(Math.random() * 9000) + 1000}`}
          </span>

          {!isHistoryView && (
            <button 
               onClick={handleSaveReport}
               disabled={isSaved || isSaving || !predictData}
               className={`text-xs font-bold px-4 py-2 rounded-xl tracking-widest transition-all border ${
                 isSaved 
                 ? 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed' 
                 : 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
               }`}
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : isSaved ? 'Record Saved' : 'Save To DB'}
            </button>
          )}
        </div>
      </div>

      {/* TARGET AREA FOR PDF */}
      {/* FIX: If generating PDF, force a vertical flex column (w-full) so it NEVER clips horizontally */}
      <div 
        ref={reportRef} 
        className={isGeneratingPDF 
          ? "flex flex-col gap-8 rounded-3xl p-8 bg-[#050a07] w-full max-w-[800px] mx-auto" 
          : "grid grid-cols-1 xl:grid-cols-2 gap-8 lg:gap-12 items-center rounded-3xl relative"}
      >
        
        {/* Cinematic Image Presentation */}
        <div className={`${activeCardStyle} p-3 relative group w-full`}>
          {!isGeneratingPDF && (
            <div className={`absolute -inset-4 bg-gradient-to-tr ${glowColor} to-transparent rounded-[3rem] blur-3xl opacity-50 z-0`}></div>
          )}
          {/* FIX: For PDF, constrain the image height so it doesn't blow up the document */}
          <div className={`relative z-10 w-full ${isGeneratingPDF ? 'h-80' : 'aspect-square'} rounded-[1.5rem] overflow-hidden bg-[#050a07] shadow-[inset_0_0_40px_rgba(0,0,0,0.8)] border border-white/5`}>
             <img src={displayImage || "/infected_leaf.png"} alt="Analyzed Leaf" crossOrigin="anonymous" className="w-full h-full object-cover opacity-90" />
             <div className="absolute inset-0 rounded-[1.5rem] border border-white/10 pointer-events-none"></div>
          </div>
        </div>

        {/* Data & Details */}
        <div className="flex flex-col space-y-6 relative z-10 w-full">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-extrabold mb-3 text-xs uppercase tracking-[0.2em]">
              <Activity className="w-4 h-4" /> 
              {isHistoryView ? 'Historical Record' : 'AI Diagnosis Complete'}
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold text-white leading-tight mb-2 tracking-tight capitalize drop-shadow-lg">
              {diseaseName}
            </h1>
            {scientificName && (
               <p className="text-slate-400 text-xl lg:text-2xl font-semibold tracking-tight italic opacity-80">
                 {scientificName}
               </p>
            )}
          </div>

          <div className={`border rounded-2xl py-3.5 px-5 flex items-center gap-3 font-extrabold text-sm tracking-widest ${!isGeneratingPDF && 'backdrop-blur-md'} w-max ${badgeStyle}`}>
            <ShieldAlert className="w-5 h-5" /> 
            RISK LEVEL: {riskLevel}
          </div>

          <div className="grid grid-cols-2 gap-5 w-full">
             <div className={`${activeCardStyle} p-6`}>
               <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.15em] mb-2 relative z-10">AI Confidence</p>
               <div className="flex items-end gap-2 text-emerald-400 relative z-10">
                 <span className={`text-5xl font-black tracking-tighter ${!isGeneratingPDF && 'drop-shadow-[0_0_15px_rgba(16,185,129,0.3)]'}`}>{confidence}<span className="text-2xl opacity-70">%</span></span>
                 <CheckCircle2 className="w-5 h-5 mb-2 opacity-90 text-emerald-500" />
               </div>
             </div>
             
             <div className={`${activeCardStyle} p-6`}>
               <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.15em] mb-3 relative z-10">Symptoms Modeled</p>
               <div className="flex items-center text-slate-200 text-sm font-medium relative z-10 leading-relaxed">
                 "{symptomsText}"
               </div>
             </div>
          </div>

          <div className={`${activeCardStyle} p-6 flex flex-col sm:flex-row items-start gap-5 w-full`}>
             <div className="bg-emerald-500/10 p-3.5 rounded-2xl shrink-0 border border-emerald-500/20 shadow-inner">
               <Info className="w-6 h-6 text-emerald-400" />
             </div>
             <div>
               <p className="text-[10px] font-extrabold text-emerald-500/70 uppercase tracking-[0.15em] mb-1.5">Recommended Treatment</p>
               <p className="text-slate-200 text-sm leading-relaxed font-medium">
                 {treatmentText}
               </p>
             </div>
          </div>

        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 pt-6 max-w-2xl mx-auto w-full relative z-20">
         <button 
           onClick={handleDownloadPDF}
           disabled={isDownloading}
           className="flex-[1.5] bg-emerald-500 hover:bg-emerald-400 text-[#05140a] font-extrabold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_15px_30px_-10px_rgba(16,185,129,0.4)] hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100 uppercase tracking-wider text-sm"
         >
           {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
           {isDownloading ? 'Capturing Report...' : 'Download Report (PDF)'}
         </button>
         
         {!isHistoryView && (
           <button 
             onClick={onBack}
             className="flex-1 bg-[#0d1b12]/80 backdrop-blur-xl hover:bg-white/10 border border-white/10 text-white font-extrabold py-4 px-6 rounded-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-wider text-sm shadow-lg"
           >
             Retake Photo
           </button>
         )}
      </div>

    </div>
  );
}