import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical, Eye, CheckCircle } from 'lucide-react';

export default function TableRowActions({ report }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isResolved, setIsResolved] = useState(false);
  const menuRef = useRef(null);

  // 1. Initialize state from LocalStorage on mount
  useEffect(() => {
    // We use the report's unique ID to track its resolution status
    if (report?.id) {
      const resolvedStatus = localStorage.getItem(`resolved_report_${report.id}`);
      if (resolvedStatus === 'true') {
        setIsResolved(true);
      }
    }
  }, [report?.id]);

  // 2. Handle closing the dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAction = (action) => {
    if (action === 'view') {
      alert(`Viewing details for case: ${report.disease}`);
      setIsOpen(false);
    }
    
    if (action === 'resolve') {
      if (!report?.id) return alert("Report ID is missing.");
      
      // Save to LocalStorage so it survives page refreshes
      localStorage.setItem(`resolved_report_${report.id}`, 'true');
      
      // Instantly update the UI state
      setIsResolved(true);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors relative"
      >
        <MoreVertical className="w-4 h-4" />
        
        {/* Premium touch: A subtle emerald indicator dot if the report is resolved */}
        {isResolved && (
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-emerald-500 rounded-full border border-[#0d1b12]"></span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-48 bg-[#0a140d]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="p-1.5 flex flex-col">
            
            <button 
              onClick={() => handleAction('view')}
              className="flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/5 rounded-xl transition-colors w-full text-left"
            >
              <Eye className="w-4 h-4 text-emerald-400" />
              View Details
            </button>

            <div className="h-px bg-white/10 my-1 mx-2"></div>

            {/* Conditional Rendering based on LocalStorage state */}
            {isResolved ? (
              <div className="flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-emerald-500/40 cursor-default w-full text-left">
                <CheckCircle className="w-4 h-4" />
                Resolved
              </div>
            ) : (
              <button 
                onClick={() => handleAction('resolve')}
                className="flex items-center gap-3 px-3 py-2.5 text-xs font-bold text-emerald-400 hover:bg-emerald-500/10 rounded-xl transition-colors w-full text-left"
              >
                <CheckCircle className="w-4 h-4" />
                Mark Resolved
              </button>
            )}

          </div>
        </div>
      )}
    </div>
  );
}