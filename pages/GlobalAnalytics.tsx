import React, { useEffect, useState, useMemo } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { Printer, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { 
  PATIENT_IDENTIFICATION_INDICATORS, 
  SAFE_SURGERY_INDICATORS, 
  PRESSURE_INJURY_INDICATORS, 
  FALLS_INDICATORS 
} from '../data/indicators';
import { GlobalFilters, IndicatorRecord, IndicatorConfig } from '../types';
import * as storage from '../services/storage';

interface GlobalAnalyticsProps {
  currentFilters: GlobalFilters;
}

const AnalysisCard: React.FC<{ indicator: IndicatorConfig, data: any[], sector: string }> = ({ indicator, data, sector }) => {
  // Sort data by year then month
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.month - b.month;
    });
  }, [data]);

  const lastPoint = sortedData[sortedData.length - 1];
  const prevPoint = sortedData[sortedData.length - 2];
  
  let trend = 'stable';
  if (lastPoint && prevPoint) {
    if (lastPoint.score > prevPoint.score) trend = 'up';
    if (lastPoint.score < prevPoint.score) trend = 'down';
  }

  // Auto interpretation
  const interpretation = useMemo(() => {
    if (sortedData.length === 0) return "Sem dados suficientes para análise.";
    
    const avg = (sortedData.reduce((acc, curr) => acc + curr.score, 0) / sortedData.length).toFixed(1);
    const goodTrend = indicator.isInverse ? trend === 'down' : trend === 'up';
    
    let text = `Média histórica de ${avg}${indicator.unit}. `;
    
    if (trend !== 'stable') {
      text += `A tendência atual é de ${trend === 'up' ? 'alta' : 'queda'}, o que é considerado ${goodTrend ? 'positivo' : 'um ponto de atenção'} para este indicador.`;
    } else {
      text += "O indicador apresenta estabilidade nos últimos períodos.";
    }
    
    return text;
  }, [sortedData, trend, indicator]);

  if (sortedData.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 break-inside-avoid shadow-sm print:shadow-none print:border-slate-300">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="font-bold text-slate-800">{indicator.name}</h4>
          <p className="text-xs text-slate-500">{indicator.description}</p>
        </div>
        <div className="flex items-center gap-1 text-sm font-bold">
          {trend === 'up' && <TrendingUp size={16} className={indicator.isInverse ? "text-red-500" : "text-emerald-500"} />}
          {trend === 'down' && <TrendingDown size={16} className={indicator.isInverse ? "text-emerald-500" : "text-red-500"} />}
          {trend === 'stable' && <Minus size={16} className="text-slate-400" />}
          <span>{lastPoint?.score}{indicator.unit}</span>
        </div>
      </div>

      <div className="h-48 w-full mb-4">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sortedData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis 
              dataKey="label" 
              tick={{fontSize: 10}} 
              interval="preserveStartEnd"
            />
            <YAxis tick={{fontSize: 10}} domain={[0, 'auto']} />
            <Tooltip />
            <Line 
              type="monotone" 
              dataKey="score" 
              stroke="#0ea5e9" 
              strokeWidth={2} 
              dot={{r: 2}}
              name={indicator.unit || "Valor"}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-slate-50 p-3 rounded text-sm text-slate-700 italic border-l-4 border-sky-400 print:bg-transparent print:p-0 print:text-xs">
        <span className="font-bold not-italic">Análise: </span>
        {interpretation}
      </div>
    </div>
  );
};

export const GlobalAnalytics: React.FC<GlobalAnalyticsProps> = ({ currentFilters }) => {
  const [allRecords, setAllRecords] = useState<IndicatorRecord[]>([]);

  useEffect(() => {
    setAllRecords(storage.loadRecords());
  }, []);

  const getIndicatorData = (indicatorId: string) => {
    // Filter by sector ONLY (ignore year/month filters to show full history)
    const relevantRecords = allRecords.filter(r => 
      r.sector === currentFilters.sector && 
      r.indicatorId === indicatorId &&
      !r.isIgnored
    );

    return relevantRecords.map(r => {
        // Recalculate score logic duplicate from Dashboard (ideal: extract to util)
        let score = 0;
        const indConfig = [
             ...PATIENT_IDENTIFICATION_INDICATORS, 
             ...SAFE_SURGERY_INDICATORS, 
             ...PRESSURE_INJURY_INDICATORS, 
             ...FALLS_INDICATORS
        ].find(i => i.id === indicatorId);

        if (indConfig) {
             if (indConfig.type === 'count') score = r.numerator;
             else if (r.denominator > 0) {
                 const factor = indConfig.type === 'rate_1000' ? 1000 : 100;
                 score = Number(((r.numerator * factor) / r.denominator).toFixed(2));
             }
        }

        return {
            year: r.year,
            month: r.month,
            label: `${r.month}/${r.year}`,
            score: score
        };
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-20 print:p-0 print:max-w-none">
      
      {/* Header controls - Hidden on Print */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-6 print:hidden">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Visão Global & Relatórios</h2>
          <p className="text-slate-500 text-lg">
            Análise histórica completa para: <span className="font-bold text-sky-600">{currentFilters.sector}</span>
          </p>
        </div>
        <button 
          onClick={handlePrint}
          className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg hover:bg-slate-700 transition-colors shadow-lg"
        >
          <Printer size={18} />
          Imprimir Relatório (PDF)
        </button>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:block mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Relatório de Indicadores de Qualidade - NQSP</h1>
        <div className="flex justify-between mt-2 border-b-2 border-black pb-2">
            <span><strong>Setor:</strong> {currentFilters.sector}</span>
            <span><strong>Data Emissão:</strong> {new Date().toLocaleDateString()}</span>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-12">
        
        <section className="print:break-after-auto">
          <h3 className="text-xl font-bold text-slate-900 mb-4 bg-slate-100 p-2 rounded print:bg-transparent print:p-0">
            Identificação do Paciente
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PATIENT_IDENTIFICATION_INDICATORS.map(ind => (
              <AnalysisCard 
                key={ind.id} 
                indicator={ind} 
                data={getIndicatorData(ind.id)} 
                sector={currentFilters.sector} 
              />
            ))}
          </div>
        </section>

        <section className="print:break-after-auto">
          <h3 className="text-xl font-bold text-slate-900 mb-4 bg-slate-100 p-2 rounded print:bg-transparent print:p-0">
            Cirurgia Segura
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SAFE_SURGERY_INDICATORS.map(ind => (
              <AnalysisCard 
                key={ind.id} 
                indicator={ind} 
                data={getIndicatorData(ind.id)} 
                sector={currentFilters.sector} 
              />
            ))}
          </div>
        </section>

        <section className="print:break-after-auto">
          <h3 className="text-xl font-bold text-slate-900 mb-4 bg-slate-100 p-2 rounded print:bg-transparent print:p-0">
            Lesão por Pressão (LPP)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PRESSURE_INJURY_INDICATORS.map(ind => (
              <AnalysisCard 
                key={ind.id} 
                indicator={ind} 
                data={getIndicatorData(ind.id)} 
                sector={currentFilters.sector} 
              />
            ))}
          </div>
        </section>

        <section className="print:break-after-auto">
          <h3 className="text-xl font-bold text-slate-900 mb-4 bg-slate-100 p-2 rounded print:bg-transparent print:p-0">
            Prevenção de Quedas
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FALLS_INDICATORS.map(ind => (
              <AnalysisCard 
                key={ind.id} 
                indicator={ind} 
                data={getIndicatorData(ind.id)} 
                sector={currentFilters.sector} 
              />
            ))}
          </div>
        </section>

      </div>

      <div className="hidden print:block mt-8 text-center text-xs text-slate-400 border-t pt-4">
        <p>Documento gerado eletronicamente pelo sistema NQSP Monitor.</p>
      </div>
    </div>
  );
};