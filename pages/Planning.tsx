import React, { useState, useEffect, useMemo } from 'react';
import { CalendarDays, User, X, Check, BarChart as BarChartIcon, Trophy } from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell 
} from 'recharts';
import { SECTORS, MONTHS, GlobalFilters, PlanningRecord } from '../types';
import * as storage from '../services/storage';

interface PlanningProps {
  currentFilters: GlobalFilters;
}

export const Planning: React.FC<PlanningProps> = ({ currentFilters }) => {
  const [planningData, setPlanningData] = useState<PlanningRecord[]>([]);
  const [editingCell, setEditingCell] = useState<{ sector: string, month: number } | null>(null);
  const [tempName, setTempName] = useState('');

  // Load Data
  useEffect(() => {
    setPlanningData(storage.loadPlanning());
  }, []);

  const getResponsible = (sector: string, month: number) => {
    const id = storage.generatePlanningId(sector, currentFilters.year, month);
    return planningData.find(r => r.id === id)?.responsible || '';
  };

  const handleCellClick = (sector: string, month: number) => {
    const currentName = getResponsible(sector, month);
    setTempName(currentName);
    setEditingCell({ sector, month });
  };

  const saveEdit = () => {
    if (!editingCell) return;

    const id = storage.generatePlanningId(editingCell.sector, currentFilters.year, editingCell.month);
    const newRecord: PlanningRecord = {
      id,
      sector: editingCell.sector,
      year: currentFilters.year,
      month: editingCell.month,
      responsible: tempName
    };

    const updated = storage.upsertPlanning(planningData, newRecord);
    setPlanningData(updated);
    storage.savePlanning(updated);
    setEditingCell(null);
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setTempName('');
  };

  // Productivity Statistics Logic
  const productivityStats = useMemo(() => {
    const currentYearData = planningData.filter(r => r.year === currentFilters.year && r.responsible.trim() !== '');
    const totalAssignments = currentYearData.length;
    
    const counts: Record<string, number> = {};
    
    currentYearData.forEach(r => {
      const name = r.responsible.trim();
      counts[name] = (counts[name] || 0) + 1;
    });

    const ranking = Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalAssignments > 0 ? ((count / totalAssignments) * 100).toFixed(1) : '0'
      }))
      .sort((a, b) => b.count - a.count); // Sort descending

    return { ranking, totalAssignments };
  }, [planningData, currentFilters.year]);

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-8 animate-in fade-in pb-20 print:p-0">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6 print:hidden">
        <div className="flex items-center gap-3">
          <div className="bg-sky-100 p-2 rounded-lg">
            <CalendarDays className="text-sky-600" size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Planejamento Anual</h2>
            <p className="text-slate-500 text-lg">
              Mapa de responsabilidades de coleta por setor e mês ({currentFilters.year})
            </p>
          </div>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print:block mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Mapa de Planejamento de Coleta - {currentFilters.year}</h1>
      </div>

      {/* The Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden print:border-slate-300">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 z-20 bg-slate-50 p-4 text-left font-bold text-slate-700 border-b border-r border-slate-200 min-w-[200px] shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                  Setor / Mês
                </th>
                {MONTHS.map(m => (
                  <th key={m.value} className="bg-slate-50 p-2 text-center font-bold text-slate-600 border-b border-slate-200 min-w-[100px]">
                    {m.label.substring(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SECTORS.map((sector) => (
                <tr key={sector} className="hover:bg-slate-50 transition-colors group">
                  <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 p-3 font-semibold text-slate-700 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] text-xs">
                    {sector}
                  </td>
                  {MONTHS.map((month) => {
                    const responsible = getResponsible(sector, month.value);
                    const isPlanned = !!responsible;
                    const isEditing = editingCell?.sector === sector && editingCell?.month === month.value;

                    return (
                      <td 
                        key={`${sector}-${month.value}`} 
                        className={`
                          p-1 border-r border-slate-100 relative h-12
                          ${!isEditing ? 'cursor-pointer hover:bg-sky-50' : ''}
                          ${isPlanned && !isEditing ? 'bg-sky-50/50' : ''}
                        `}
                        onClick={() => !isEditing && handleCellClick(sector, month.value)}
                      >
                        {isEditing ? (
                          <div className="absolute inset-0 z-30 bg-white flex items-center p-1 shadow-lg ring-2 ring-sky-500 rounded-sm">
                            <input 
                              autoFocus
                              className="w-full h-full px-2 text-xs outline-none bg-transparent text-slate-900"
                              placeholder="Nome..."
                              value={tempName}
                              onChange={(e) => setTempName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit();
                                if (e.key === 'Escape') cancelEdit();
                              }}
                            />
                            <button onClick={saveEdit} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded">
                              <Check size={14} />
                            </button>
                            <button onClick={cancelEdit} className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded">
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center">
                            {isPlanned ? (
                              <div className="flex items-center justify-center gap-1 w-full px-1">
                                <span className="text-[10px] font-medium text-sky-700 truncate w-full text-center" title={responsible}>
                                  {responsible}
                                </span>
                              </div>
                            ) : (
                              <div className="w-1.5 h-1.5 rounded-full bg-slate-200 group-hover:bg-slate-300"></div>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 flex items-center gap-4 text-sm text-slate-600 print:hidden">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-sky-100 border border-sky-200 rounded"></div>
          <span>Avaliação Planejada</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-white border border-slate-200 rounded"></div>
          <span>Sem Avaliação</span>
        </div>
        <div className="ml-auto text-xs text-slate-400">
          Clique na célula para editar o responsável. Deixe em branco para remover.
        </div>
      </div>

      {/* Productivity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-6 border-t border-slate-200 break-inside-avoid">
        
        {/* Chart Column */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
              <BarChartIcon size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Ranking de Produtividade</h3>
              <p className="text-xs text-slate-500">Distribuição visual da carga de trabalho ({currentFilters.year})</p>
            </div>
          </div>
          
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productivityStats.ranking} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  tick={{ fill: '#475569', fontSize: 12 }} 
                  width={100}
                />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" name="Setores/Meses" radius={[0, 4, 4, 0]} barSize={20}>
                  {productivityStats.ranking.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#0ea5e9' : '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* List Column */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
              <Trophy size={20} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800">Detalhes da Equipe</h3>
              <p className="text-xs text-slate-500">Total de alocações: <strong className="text-slate-900">{productivityStats.totalAssignments}</strong></p>
            </div>
          </div>

          <div className="overflow-y-auto max-h-64 pr-2">
            <table className="w-full text-sm">
              <thead className="text-xs text-slate-400 font-semibold uppercase border-b border-slate-100">
                <tr>
                  <th className="text-left py-2">Colaborador</th>
                  <th className="text-center py-2">Visitas</th>
                  <th className="text-right py-2">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {productivityStats.ranking.length === 0 ? (
                   <tr>
                     <td colSpan={3} className="py-4 text-center text-slate-400 italic text-xs">
                       Nenhum responsável atribuído ainda.
                     </td>
                   </tr>
                ) : (
                  productivityStats.ranking.map((item, index) => (
                    <tr key={item.name} className="group hover:bg-slate-50 transition-colors">
                      <td className="py-3 flex items-center gap-2">
                        <span className={`
                          w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold
                          ${index === 0 ? 'bg-amber-100 text-amber-700' : 
                            index === 1 ? 'bg-slate-100 text-slate-600' : 
                            index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-400'}
                        `}>
                          {index + 1}
                        </span>
                        <span className="font-medium text-slate-700 group-hover:text-sky-600">{item.name}</span>
                      </td>
                      <td className="py-3 text-center font-bold text-slate-800">
                        {item.count}
                      </td>
                      <td className="py-3 text-right text-slate-500 text-xs">
                        {item.percentage}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
};