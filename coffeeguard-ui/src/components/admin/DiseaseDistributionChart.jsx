import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Activity } from 'lucide-react';

export default function DiseaseDistributionChart({ reports = [] }) {
  const data = useMemo(() => {
    const counts = {};
    reports.forEach(r => {
      const disease = r.disease || 'Unknown';
      counts[disease] = (counts[disease] || 0) + 1;
    });
    
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value); // Sort highest to lowest
  }, [reports]);

  // Premium palette
  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#64748b'];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#0a140d]/90 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-2xl">
          <p className="text-white font-bold text-sm capitalize mb-1">{payload[0].name}</p>
          <p className="text-emerald-400 font-extrabold text-xs uppercase tracking-widest">{payload[0].value} Cases</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full min-h-[350px]">
      <h3 className="text-sm font-bold text-white flex items-center gap-2.5 uppercase tracking-[0.08em] mb-6">
        <span className="w-1 h-4 bg-emerald-500 rounded-full" />
        Disease Distribution
      </h3>
      
      {data.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-xs font-bold uppercase tracking-widest">
          No data available
        </div>
      ) : (
        <div className="flex-1 flex flex-col md:flex-row items-center gap-6">
          <div className="w-full md:w-1/2 h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  stroke="none"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          {/* Custom Sleek Legend */}
          <div className="w-full md:w-1/2 flex flex-col gap-3">
            {data.slice(0, 5).map((entry, index) => (
              <div key={entry.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-xs text-slate-300 font-medium capitalize truncate max-w-[120px]">{entry.name}</span>
                </div>
                <span className="text-xs font-extrabold text-white">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}