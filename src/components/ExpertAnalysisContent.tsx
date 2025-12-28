import { Calculator, Wrench, BarChart3, Zap, CheckCircle, Info, ChevronDown, Activity } from 'lucide-react';
import { cn } from '../lib/utils';
import { DataTable } from './DataTable';
import { Tooltip } from './Tooltip';
import type { PatternBasedAnalysis } from '../lib/pattern-based-expert';
import { useState } from 'react';

interface SheetDetail {
    id: string;
    program_number: string;
    program_name: string;
    plan_time: number;
    actual_time: number;
    feed_rate: number | null;
    gap_rate: number | null;
    problem_category: string;
    problem_description: string;
}

interface HeaderInfo {
    performance_score: number;
}

interface ExpertAnalysisContentProps {
    analysis: PatternBasedAnalysis;
    rawData?: SheetDetail[];
    header?: HeaderInfo | null;
}

export function ExpertAnalysisContent({ analysis, rawData = [], header }: ExpertAnalysisContentProps) {
    const [expandedSections, setExpandedSections] = useState<Set<string>>(
        new Set(['summary', 'programs', 'problems', 'correlations'])
    );

    const toggleSection = (section: string) => {
        setExpandedSections(prev => {
            const next = new Set(prev);
            if (next.has(section)) {
                next.delete(section);
            } else {
                next.add(section);
            }
            return next;
        });
    };

    const formatTime = (seconds: number) => {
        const h = Math.floor(Math.abs(seconds) / 3600);
        const m = Math.floor((Math.abs(seconds) % 3600) / 60);
        const s = Math.floor(Math.abs(seconds) % 60);
        return `${seconds < 0 ? '-' : ''}${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const avgGap = analysis.time_deviation_analysis.summary.avg_deviation_percent;
    const onTimeRate = (analysis.time_deviation_analysis.summary.on_time_count / analysis.time_deviation_analysis.summary.total_programs) * 100;

    // Sheet Summary Calculations
    const totalPlan = rawData.reduce((sum, r) => sum + r.plan_time, 0);
    const totalActual = rawData.reduce((sum, r) => sum + r.actual_time, 0);
    const totalGap = totalActual - totalPlan;

    // CHANGED: Use Total Gap % (Weighted) instead of Average of Gap Rates to match Sheet Entry logic
    const avgGapRate = totalPlan > 0 ? ((totalActual - totalPlan) / totalPlan) * 100 : 0;

    const feedUnder = rawData.filter(r => r.feed_rate !== null && r.feed_rate < 100).length;
    const maxDev = rawData.length > 0 ? Math.max(...rawData.map(r => Math.abs(r.gap_rate || 0))) : 0;

    return (
        <div className="space-y-6">

            {/* ==================== SHEET SUMMARY (OPERATIONAL) ==================== */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <Activity size={18} className="text-blue-600" />
                        Sheet Summary
                    </h3>
                </div>

                <div className="p-6">
                    {/* Main Metrics Grid */}
                    <div className="grid grid-cols-4 gap-4 mb-6">
                        <div className="text-center">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">Programs</div>
                            <div className="text-2xl font-bold text-gray-900">{rawData.length}</div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">Plan Time</div>
                            <div className="text-lg font-bold text-blue-600 font-mono">
                                {formatTime(totalPlan)}
                            </div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">Actual Time</div>
                            <div className="text-lg font-bold text-indigo-600 font-mono">
                                {formatTime(totalActual)}
                            </div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold flex items-center justify-center gap-1">
                                Gap
                                <Tooltip content="Selisih Total = Σ(Actual Time) - Σ(Plan Time). Menunjukkan apakah total pengerjaan overtime (+) atau under-time (-)." />
                            </div>
                            <div className={cn("text-lg font-bold font-mono",
                                totalGap > 0 ? "text-red-600" : totalGap < 0 ? "text-orange-600" : "text-green-600"
                            )}>
                                {totalGap > 0 ? '+' : ''}{formatTime(totalGap)}
                            </div>
                        </div>
                    </div>

                    {/* Secondary Metrics Grid */}
                    <div className="grid grid-cols-4 gap-4 pb-6 border-b border-gray-100">
                        <div className="text-center">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold flex items-center justify-center gap-1">
                                Gap %
                                <Tooltip content="Rata-rata % Gap = Average((Actual - Plan) / Plan). Mengukur rata-rata inefisiensi relatif per program." />
                            </div>
                            <div className={cn("text-xl font-bold",
                                avgGapRate > 10 ? "text-red-600" : avgGapRate < -10 ? "text-orange-600" : "text-green-600"
                            )}>
                                {avgGapRate > 0 ? '+' : ''}{avgGapRate.toFixed(1)}%
                            </div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold flex items-center justify-center gap-1">
                                Status
                                <Tooltip content="Status ditentukan oleh Rata-rata % Gap. 'Ok' jika |Avg Gap| ≤ 10%, 'Variance' jika > 10%." />
                            </div>
                            <div className={cn("inline-block px-3 py-1 rounded-full text-sm font-bold",
                                avgGapRate > 10 ? "bg-red-100 text-red-700" :
                                    avgGapRate < -10 ? "bg-orange-100 text-orange-700" :
                                        "bg-green-100 text-green-700"
                            )}>
                                {avgGapRate > 10 ? "Over" : avgGapRate < -10 ? "Under" : "Ok"}
                            </div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold">Feed &lt; 100%</div>
                            <div className="text-xl font-bold text-gray-900">
                                {feedUnder}
                            </div>
                        </div>

                        <div className="text-center border-l border-gray-200">
                            <div className="text-xs text-gray-500 mb-1 uppercase tracking-wider font-semibold flex items-center justify-center gap-1">
                                Max Dev
                                <Tooltip content="Max Deviation = Nilai tertinggi dari |Gap %| di antara semua program. Menunjukkan kasus outlier terburuk." />
                            </div>
                            <div className="text-xl font-bold text-red-600">
                                {maxDev.toFixed(1)}%
                            </div>
                        </div>
                    </div>

                    {/* Performance Score Card */}
                    {header && (
                        <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-6">
                                    <div className="text-center">
                                        <div className="text-xs text-blue-600 font-bold mb-1 uppercase tracking-widest">Performance Score</div>
                                        <div className={cn("text-5xl font-black",
                                            header.performance_score >= 90 ? "text-green-600" :
                                                header.performance_score >= 75 ? "text-blue-600" :
                                                    header.performance_score >= 60 ? "text-yellow-600" : "text-red-600"
                                        )}>
                                            <div className="text-5xl font-black">{header.performance_score.toFixed(1)}</div>
                                            {/* Fuzzy Logic Tooltip placed near score */}
                                            <div className="mt-1">
                                                <Tooltip content="Fuzzy Score (0-100) = Fungsi dari (Efisiensi Waktu + Konsistensi + Kompleksitas). Lebih akurat dari sekadar rata-rata." />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="h-16 w-px bg-blue-200"></div>
                                    <div>
                                        <div className={cn("text-3xl font-black mb-1",
                                            header.performance_score >= 90 ? "text-green-600" :
                                                header.performance_score >= 75 ? "text-blue-600" :
                                                    header.performance_score >= 60 ? "text-yellow-600" : "text-red-600"
                                        )}>
                                            {header.performance_score >= 90 ? "Excellent" :
                                                header.performance_score >= 75 ? "Good" :
                                                    header.performance_score >= 60 ? "Fair" : "Poor"}
                                        </div>
                                        <div className="text-xs text-blue-500 font-semibold uppercase tracking-wider">Fuzzy Logic Calculation</div>
                                    </div>
                                </div>
                                <div className="flex-1 max-w-md ml-12">
                                    <div className="h-8 bg-white rounded-full overflow-hidden p-1 shadow-inner border border-blue-100">
                                        <div
                                            className={cn("h-full rounded-full transition-all duration-1000",
                                                header.performance_score >= 90 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                                                    header.performance_score >= 75 ? 'bg-gradient-to-r from-blue-400 to-blue-600' :
                                                        header.performance_score >= 60 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' : 'bg-gradient-to-r from-red-400 to-red-600'
                                            )}
                                            style={{ width: `${header.performance_score}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between text-[10px] font-bold text-blue-400 mt-2 px-1">
                                        <span>MIN</span>
                                        <span>THRESHOLD 60</span>
                                        <span>BAIK 75</span>
                                        <span>MAKS 100</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ==================== PERFORMANCE SUMMARY ==================== */}
            <ContentSection
                title="Performance Summary"
                icon={<Calculator size={19} />}
                isExpanded={expandedSections.has('summary')}
                onToggle={() => toggleSection('summary')}
            >
                <div className="space-y-5">
                    {/* KPI Grid */}
                    <div className="grid md:grid-cols-4 gap-4">
                        <KPICard
                            label="Overall Score"
                            value={analysis.overall_score}
                            max={100}
                            status={analysis.overall_score >= 75 ? "good" : analysis.overall_score >= 60 ? "warning" : "critical"}
                            tooltip="Calculated Score = Base Score - (Critical Outliers + Time Deviation Penalties + Problem Impact + Inconsistency)."
                        />
                        <KPICard
                            label="On-Time Rate"
                            value={Math.round(onTimeRate)}
                            max={100}
                            suffix="%"
                            status={onTimeRate >= 70 ? "good" : onTimeRate >= 50 ? "warning" : "critical"}
                            tooltip="Rate = (Jumlah Program dengan |Gap| ≤ 10%) / Total Program."
                        />
                        <KPICard
                            label="Avg Deviation"
                            value={Math.abs(avgGap)}
                            suffix="%"
                            isNegative={avgGap > 10}
                            status={Math.abs(avgGap) <= 5 ? "good" : Math.abs(avgGap) <= 10 ? "warning" : "critical"}
                            tooltip="Avg Abs Deviation = Σ|Actual - Plan| / Total Program. Mengukur rata-rata melesetnya waktu (absolut)."
                        />
                        <KPICard
                            label="Total Issues"
                            value={analysis.problem_analysis.total_problems}
                            status={analysis.problem_analysis.total_problems === 0 ? "good" : analysis.problem_analysis.total_problems <= 3 ? "warning" : "critical"}
                            tooltip="Total Count = Jumlah deteksi anomali pada Parameter + Masalah Operasional yang teridentifikasi."
                        />
                    </div>

                    {/* Score Breakdown Detail - NEW */}
                    <div className="mt-6">
                        <ScoreBreakdownCard breakdown={analysis.score_breakdown} />
                    </div>

                    {/* Key Findings */}
                    <div className="grid md:grid-cols-2 gap-4">
                        {analysis.strengths.length > 0 && (
                            <FindingsBox title="Strengths" type="positive" items={analysis.strengths} />
                        )}
                        {analysis.warnings.length > 0 && (
                            <FindingsBox title="Action Items" type="warning" items={analysis.warnings} />
                        )}
                    </div>

                    {/* Insights */}
                    {analysis.time_deviation_analysis.insights.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-slate-900 mb-3 uppercase tracking-wide">Key Insights</h4>
                            <div className="grid md:grid-cols-2 gap-3">
                                {analysis.time_deviation_analysis.insights.map((insight, i) => (
                                    <div key={i} className="flex gap-2 text-sm text-slate-700 bg-white p-3 rounded border border-slate-200">
                                        <span className="text-slate-400 font-semibold">•</span>
                                        <span>{insight}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </ContentSection>

            {/* ==================== PROGRAM ANALYSIS ==================== */}
            {rawData.length > 0 && (
                <ContentSection
                    title="Program Analysis"
                    icon={<BarChart3 size={19} />}
                    isExpanded={expandedSections.has('programs')}
                    onToggle={() => toggleSection('programs')}
                >
                    <div className="space-y-4">
                        {/* Stats Bar */}
                        <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
                            <StatBadge label="Total" value={rawData.length} variant="default" />
                            <StatBadge label="On-Time" value={rawData.filter(r => Math.abs(r.gap_rate || 0) <= 10).length} variant="success" />
                            <StatBadge label="Delayed" value={rawData.filter(r => (r.gap_rate || 0) > 10).length} variant="error" />
                            <StatBadge label="Early" value={rawData.filter(r => (r.gap_rate || 0) < -10).length} variant="info" />
                            <div className="ml-auto text-sm text-slate-600">
                                Avg Gap: <span className="font-semibold">{(rawData.reduce((sum, r) => sum + (r.gap_rate || 0), 0) / rawData.length).toFixed(1)}%</span>
                            </div>
                        </div>

                        {/* Data Table */}
                        <div className="rounded-lg overflow-hidden">
                            <DataTable<SheetDetail>
                                data={rawData}
                                columns={[
                                    {
                                        key: 'id',
                                        header: '#',
                                        width: 'w-16',
                                        render: (_, idx: number) => <span className="text-gray-600 font-medium">{idx + 1}</span>
                                    },
                                    {
                                        key: 'program_number',
                                        header: 'Program',
                                        sortable: true,
                                        render: (row: SheetDetail) => (
                                            <div>
                                                <div className="font-semibold text-gray-900">{row.program_number}</div>
                                                <div className="text-xs text-gray-500 mt-0.5">{row.program_name}</div>
                                            </div>
                                        )
                                    },
                                    {
                                        key: 'plan_time',
                                        header: 'Plan',
                                        sortable: true,
                                        render: (row: SheetDetail) => (
                                            <div className="font-mono text-gray-700 text-xs text-center">{formatTime(row.plan_time)}</div>
                                        )
                                    },
                                    {
                                        key: 'actual_time',
                                        header: 'Actual',
                                        sortable: true,
                                        render: (row: SheetDetail) => (
                                            <div className="font-mono text-gray-900 text-xs font-semibold text-center">{formatTime(row.actual_time)}</div>
                                        )
                                    },
                                    {
                                        key: 'variance',
                                        header: 'Variance',
                                        render: (row: SheetDetail) => {
                                            const gap = row.gap_rate || 0;
                                            const isOnTime = Math.abs(gap) <= 10;
                                            const isDelayed = gap > 10;

                                            // Determine colors similar to original table
                                            const timeColor = row.actual_time > row.plan_time ? "text-red-700" : "text-emerald-700";
                                            const gapColor = isOnTime ? "text-emerald-600" : isDelayed ? "text-red-600" : "text-sky-600";

                                            return (
                                                <div className="flex flex-col items-center gap-0.5">
                                                    <span className={cn("font-mono text-xs font-semibold", timeColor)}>
                                                        {row.actual_time > row.plan_time ? '+' : ''}{formatTime(row.actual_time - row.plan_time)}
                                                    </span>
                                                    <span className={cn("text-xs font-bold", gapColor)}>
                                                        ({gap > 0 ? '+' : ''}{gap.toFixed(1)}%)
                                                    </span>
                                                </div>
                                            );
                                        }
                                    },
                                    {
                                        key: 'status',
                                        header: 'Status',
                                        render: (row: SheetDetail) => {
                                            const gap = row.gap_rate || 0;
                                            const isOnTime = Math.abs(gap) <= 10;
                                            const isDelayed = gap > 10;

                                            return (
                                                <div className="text-center">
                                                    <span className={cn("inline-block px-2.5 py-1 rounded-md text-xs font-semibold",
                                                        isOnTime && "bg-emerald-100 text-emerald-800",
                                                        isDelayed && "bg-red-100 text-red-800",
                                                        !isOnTime && !isDelayed && "bg-sky-100 text-sky-800"
                                                    )}>
                                                        {isOnTime ? "On-Time" : isDelayed ? "Delayed" : "Early"}
                                                    </span>
                                                </div>
                                            );
                                        }
                                    },
                                    {
                                        key: 'problem_category',
                                        header: 'Issues',
                                        render: (row: SheetDetail) => row.problem_description ? (
                                            <div className="text-xs">
                                                <div className="font-semibold text-red-700">{row.problem_category}</div>
                                                <div className="text-gray-600 mt-0.5">{row.problem_description}</div>
                                            </div>
                                        ) : (
                                            <span className="text-xs text-gray-400">—</span>
                                        )
                                    }
                                ]}
                                pageSize={10}
                                className="border border-slate-200 shadow-none rounded-lg"
                            />
                        </div>
                    </div>
                </ContentSection>
            )}

            {/* ==================== PROBLEM ANALYSIS ==================== */}
            <ContentSection
                title="Problem Analysis"
                icon={<Wrench size={19} />}
                isExpanded={expandedSections.has('problems')}
                onToggle={() => toggleSection('problems')}
            >
                <div className="space-y-4">
                    {analysis.problem_analysis.insights.length > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-amber-900 mb-3 uppercase tracking-wide">Analysis Summary</h4>
                            <ul className="space-y-2">
                                {analysis.problem_analysis.insights.map((insight, i) => (
                                    <li key={i} className="text-sm text-amber-900 flex gap-2">
                                        <span className="text-amber-600 font-semibold">•</span>
                                        <span>{insight}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {analysis.problem_analysis.patterns.length > 0 ? (
                        <div className="space-y-3">
                            {analysis.problem_analysis.patterns.map((problem, idx) => (
                                <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className="text-xs font-bold text-slate-600 bg-slate-200 px-2 py-1 rounded">
                                                        ISSUE #{idx + 1}
                                                    </span>
                                                    <span className="text-xs text-slate-600">
                                                        {problem.occurrence_count} occurrence{problem.occurrence_count > 1 ? 's' : ''}
                                                    </span>
                                                </div>
                                                <h4 className="font-semibold text-slate-900 mb-1">{problem.problem_description}</h4>
                                                <div className="text-xs text-slate-600">
                                                    Impact: <span className="font-semibold text-red-700">+{problem.avg_time_impact_percent.toFixed(1)}%</span>
                                                    {' • '}
                                                    Time Lost: <span className="font-semibold">{formatTime(problem.total_time_lost_seconds)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 grid md:grid-cols-2 gap-4">
                                        <div>
                                            <h5 className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">Affected Operations</h5>
                                            <div className="flex flex-wrap gap-2">
                                                {problem.affected_operations.map((op: string, i: number) => (
                                                    <span key={i} className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-medium border border-slate-200">
                                                        {op}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">Recommendations</h5>
                                            <ul className="space-y-1.5">
                                                {problem.recommendations.map((rec: string, i: number) => (
                                                    <li key={i} className="text-xs text-slate-700 flex gap-2">
                                                        <CheckCircle size={14} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                                                        <span>{rec}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center p-8 bg-emerald-50 border border-emerald-200 rounded-lg">
                            <CheckCircle size={48} className="mx-auto text-emerald-600 mb-2" />
                            <p className="font-semibold text-emerald-900">No Issues Detected</p>
                            <p className="text-sm text-emerald-700 mt-1">All programs completed without problems</p>
                        </div>
                    )}

                    {analysis.predictive_insights.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-slate-900 mb-3 uppercase tracking-wide flex items-center gap-2">
                                <Zap size={16} className="text-slate-700" />
                                Predictive Insights
                            </h4>
                            <ul className="space-y-2">
                                {analysis.predictive_insights.map((insight, i) => (
                                    <li key={i} className="text-sm text-slate-700 flex gap-2 bg-white p-3 rounded border border-slate-200">
                                        <span className="text-slate-400 font-semibold">→</span>
                                        <span>{insight}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </ContentSection>

            {/* ==================== PARAMETER CORRELATIONS ==================== */}
            <ContentSection
                title="Parameter Correlations"
                icon={<BarChart3 size={19} />}
                isExpanded={expandedSections.has('correlations')}
                onToggle={() => toggleSection('correlations')}
            >
                <div className="space-y-4">
                    {analysis.parameter_correlations.insights.length > 0 && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                            <h4 className="text-sm font-semibold text-emerald-900 mb-3 uppercase tracking-wide">Optimization Opportunities</h4>
                            <div className="grid md:grid-cols-2 gap-2">
                                {analysis.parameter_correlations.insights.map((insight, i) => (
                                    <div key={i} className="text-sm text-emerald-900 flex gap-2 bg-white p-2 rounded border border-emerald-200">
                                        <span className="text-emerald-600 font-semibold">•</span>
                                        <span>{insight}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {analysis.parameter_correlations.correlations.length > 0 ? (
                        <div className="space-y-3">
                            {analysis.parameter_correlations.correlations.map((corr, idx) => (
                                <div key={idx} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                                        <h4 className="font-semibold text-slate-900">{corr.parameter}</h4>
                                        <div className="flex items-center gap-2">
                                            <span className={cn("px-2.5 py-1 rounded-md text-xs font-semibold",
                                                corr.correlation_type === 'POSITIVE' && "bg-emerald-100 text-emerald-800",
                                                corr.correlation_type === 'NEGATIVE' && "bg-red-100 text-red-800",
                                                corr.correlation_type === 'NEUTRAL' && "bg-slate-100 text-slate-800"
                                            )}>
                                                {corr.correlation_type}
                                            </span>
                                            <span className="text-xs text-slate-600 font-medium">
                                                {corr.confidence}% confidence
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-4 space-y-4">
                                        <div className="grid md:grid-cols-2 gap-4">
                                            <div>
                                                <div className="text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">Impact</div>
                                                <p className="text-sm text-slate-900">{corr.impact_description}</p>
                                            </div>
                                            <div>
                                                <div className="text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wide">Recommendation</div>
                                                <p className="text-sm text-slate-900">{corr.recommendation}</p>
                                            </div>
                                        </div>
                                        <div className="grid md:grid-cols-2 gap-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                                            <div>
                                                <div className="text-xs text-slate-600 mb-1 font-medium">Optimal Range</div>
                                                <div className="font-semibold text-slate-900">{corr.optimal_range}</div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-slate-600 mb-1 font-medium">Current Usage</div>
                                                <div className="font-semibold text-slate-900">{corr.current_usage}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center p-8 bg-slate-50 border border-slate-200 rounded-lg">
                            <Info size={48} className="mx-auto text-slate-400 mb-2" />
                            <p className="font-semibold text-slate-700">Insufficient Data</p>
                            <p className="text-sm text-slate-600 mt-1">More data needed for correlation analysis</p>
                        </div>
                    )}
                </div>
            </ContentSection>

        </div>
    );
}

// ==================== HELPER COMPONENTS ====================

interface ContentSectionProps {
    title: string;
    icon: React.ReactNode;
    isExpanded: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}

function ContentSection({ title, icon, isExpanded, onToggle, children }: ContentSectionProps) {
    return (
        <div className="bg-white border border-blue-200 rounded-lg overflow-hidden shadow-sm">
            <button
                onClick={onToggle}
                className="w-full px-5 py-4 flex items-center justify-between bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="text-blue-100">
                        {icon}
                    </div>
                    <h2 className="text-base font-semibold uppercase tracking-wide">{title}</h2>
                </div>
                <ChevronDown className={cn("text-blue-300 transition-transform", isExpanded && "rotate-180")} size={20} />
            </button>
            {isExpanded && (
                <div className="p-5 bg-white">
                    {children}
                </div>
            )}
        </div>
    );
}

function KPICard({ label, value, max, suffix, isNegative, status, tooltip }: {
    label: string;
    value: number;
    max?: number;
    suffix?: string;
    isNegative?: boolean;
    status: 'good' | 'warning' | 'critical';
    tooltip?: string;
}) {
    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide flex items-center justify-between">
                {label}
                {tooltip && <Tooltip content={tooltip} />}
            </div>
            <div className="flex items-baseline gap-1 mb-2">
                <span className={cn("text-3xl font-bold",
                    status === 'good' && "text-emerald-700",
                    status === 'warning' && "text-amber-700",
                    status === 'critical' && "text-red-700"
                )}>
                    {isNegative && value > 0 ? '+' : ''}{value}
                </span>
                {suffix && <span className="text-base text-slate-600">{suffix}</span>}
                {max && <span className="text-sm text-slate-400">/ {max}</span>}
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                    className={cn("h-full transition-all",
                        status === 'good' && "bg-emerald-500",
                        status === 'warning' && "bg-amber-500",
                        status === 'critical' && "bg-red-500"
                    )}
                    style={{ width: max ? `${(value / max) * 100}%` : '100%' }}
                />
            </div>
        </div>
    );
}

function FindingsBox({ title, type, items }: { title: string; type: 'positive' | 'warning'; items: string[] }) {
    return (
        <div className={cn("border rounded-lg p-4",
            type === 'positive' && "bg-emerald-50 border-emerald-200",
            type === 'warning' && "bg-amber-50 border-amber-200"
        )}>
            <h4 className={cn("text-sm font-semibold mb-3 uppercase tracking-wide",
                type === 'positive' && "text-emerald-900",
                type === 'warning' && "text-amber-900"
            )}>
                {title}
            </h4>
            <ul className="space-y-2">
                {items.map((item, i) => (
                    <li key={i} className={cn("text-sm flex gap-2",
                        type === 'positive' && "text-emerald-900",
                        type === 'warning' && "text-amber-900"
                    )}>
                        <span className={cn("font-semibold",
                            type === 'positive' && "text-emerald-600",
                            type === 'warning' && "text-amber-600"
                        )}>•</span>
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function StatBadge({ label, value, variant }: { label: string; value: number; variant: 'default' | 'success' | 'error' | 'info' }) {
    return (
        <div className={cn("px-3 py-1.5 rounded-md text-xs font-semibold border",
            variant === 'default' && "bg-blue-100 border-blue-200 text-blue-700",
            variant === 'success' && "bg-emerald-100 border-emerald-200 text-emerald-700",
            variant === 'error' && "bg-red-100 border-red-200 text-red-700",
            variant === 'info' && "bg-sky-100 border-sky-200 text-sky-700"
        )}>
            {label}: <span className="font-bold">{value}</span>
        </div>
    );
}
function ScoreBreakdownCard({ breakdown }: { breakdown: PatternBasedAnalysis['score_breakdown'] }) {
    if (!breakdown) return null;

    return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-200/50 px-4 py-2 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">AI Score Calculation Detail</span>
                <span className="text-[10px] text-slate-500 font-medium">Methodology: Risk & Performance Weighted Average</span>
            </div>
            <div className="p-4 space-y-3">
                <ScoreLine label="Base System Score" value={breakdown.base} isBase />

                {(breakdown.outliers.critical !== 0) && (
                    <ScoreLine
                        label="Critical Parameter Outliers"
                        value={breakdown.outliers.critical}
                        detail="Large deviation in RPM/Feed/Standard deviation"
                    />
                )}

                {(breakdown.outliers.warning !== 0 || breakdown.outliers.info !== 0) && (
                    <ScoreLine
                        label="Minor Parameter Deviations"
                        value={breakdown.outliers.warning + breakdown.outliers.info}
                        detail="Warnings and info-level parameter variations"
                    />
                )}

                {breakdown.time_deviation !== 0 && (
                    <ScoreLine
                        label="Actual Time Accuracy"
                        value={breakdown.time_deviation}
                        isPositive={breakdown.time_deviation > 0}
                        detail={breakdown.time_deviation > 0 ? "Bonus: Highly accurate or ahead of plan" : "Penalty: Average time deviation exceeds threshold"}
                    />
                )}

                {breakdown.problems !== 0 && (
                    <ScoreLine
                        label="Operational Problem Impact"
                        value={breakdown.problems}
                        detail="Deduction based on frequency and time impact of logged problems"
                    />
                )}

                {breakdown.consistency !== 0 && (
                    <ScoreLine
                        label="Process Consistency"
                        value={breakdown.consistency}
                        isPositive={breakdown.consistency > 0}
                        detail={breakdown.consistency > 0 ? "Bonus: Low variation in cutting parameters" : "Penalty: Inconsistent parameters across programs"}
                    />
                )}

                <div className="pt-2 border-t border-slate-200 mt-2 flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-900">Total AI Quality Score</span>
                    <span className="text-xl font-black text-blue-700">
                        {Math.round(breakdown.base + breakdown.outliers.critical + breakdown.outliers.warning + breakdown.outliers.info + breakdown.time_deviation + breakdown.problems + breakdown.consistency)}
                    </span>
                </div>
            </div>
        </div>
    );
}

function ScoreLine({ label, value, detail, isBase, isPositive }: { label: string; value: number; detail?: string; isBase?: boolean; isPositive?: boolean }) {
    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
                <div className="text-sm font-semibold text-slate-800">{label}</div>
                {detail && <div className="text-[10px] text-slate-500 leading-tight">{detail}</div>}
            </div>
            <div className={cn("text-sm font-mono font-bold whitespace-nowrap",
                isBase ? "text-slate-900" : (value > 0 || isPositive) ? "text-emerald-600" : "text-red-500"
            )}>
                {isBase ? '' : (value > 0 || isPositive) ? '+' : ''}{value}
            </div>
        </div>
    );
}
