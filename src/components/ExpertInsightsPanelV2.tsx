import { Brain, AlertTriangle, CheckCircle, Info, TrendingUp, Lightbulb, ChevronDown, ChevronUp, Calculator, Database, Target, Clock, Wrench, BarChart3, Zap, X, Download, Award, Activity } from 'lucide-react';
import { cn } from '../lib/utils';
import type { PatternBasedAnalysis } from '../lib/pattern-based-expert';
import { useState } from 'react';

interface ExpertInsightsPanelProps {
    analysis: PatternBasedAnalysis | null;
    loading?: boolean;
}

export function ExpertInsightsPanelV2({ analysis, loading }: ExpertInsightsPanelProps) {
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['summary', 'time', 'problems', 'correlations']));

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

    if (loading) {
        return (
            <div className="fixed inset-0 bg-gradient-to-br from-slate-900/95 via-blue-900/95 to-slate-900/95 backdrop-blur-sm flex items-center justify-center z-50">
                <div className="bg-white rounded-2xl p-10 max-w-md w-full mx-4 shadow-2xl border border-blue-100">
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative">
                            <div className="absolute inset-0 bg-blue-500 rounded-full blur-xl opacity-50 animate-pulse"></div>
                            <Brain className="relative animate-pulse text-blue-600" size={56} />
                        </div>
                        <div className="text-center">
                            <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">AI Analysis in Progress</h3>
                            <p className="text-gray-600 mt-2">Comprehensive expert analysis running...</p>
                            <div className="mt-4 flex items-center justify-center gap-1">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!analysis) return null;

    const getScoreColor = (score: number) => {
        if (score >= 90) return { bg: 'bg-emerald-500', text: 'text-emerald-600', light: 'bg-emerald-50', border: 'border-emerald-200' };
        if (score >= 75) return { bg: 'bg-blue-500', text: 'text-blue-600', light: 'bg-blue-50', border: 'border-blue-200' };
        if (score >= 60) return { bg: 'bg-amber-500', text: 'text-amber-600', light: 'bg-amber-50', border: 'border-amber-200' };
        if (score >= 40) return { bg: 'bg-orange-500', text: 'text-orange-600', light: 'bg-orange-50', border: 'border-orange-200' };
        return { bg: 'bg-red-500', text: 'text-red-600', light: 'bg-red-50', border: 'border-red-200' };
    };

    const scoreColors = getScoreColor(analysis.overall_score);

    const formatTime = (seconds: number) => {
        const h = Math.floor(Math.abs(seconds) / 3600);
        const m = Math.floor((Math.abs(seconds) % 3600) / 60);
        const s = Math.floor(Math.abs(seconds) % 60);
        return `${seconds < 0 ? '-' : ''}${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 bg-gradient-to-br from-slate-900/95 via-blue-900/95 to-slate-900/95 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-7xl w-full my-8 shadow-2xl border border-blue-100 animate-in fade-in duration-300">

                {/* MODERN HEADER */}
                <div className="relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700"></div>
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMCAwIDAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA1IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40"></div>

                    <div className="relative px-8 py-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="relative">
                                    <div className="absolute inset-0 bg-white/20 rounded-2xl blur-xl"></div>
                                    <div className="relative bg-white/10 backdrop-blur-lg rounded-2xl p-3 border border-white/20">
                                        <Brain size={36} className="text-white" />
                                    </div>
                                </div>
                                <div>
                                    <h2 className="text-3xl font-bold text-white flex items-center gap-2">
                                        Expert Analysis Report
                                        <Award size={24} className="text-yellow-300" />
                                    </h2>
                                    <p className="text-blue-100 mt-1">
                                        Comprehensive AI-Powered Analysis • {analysis.time_deviation_analysis.summary.total_programs} Programs
                                    </p>
                                </div>
                            </div>

                            {/* SCORE BADGE */}
                            <div className="flex items-center gap-4">
                                <div className="text-right text-white">
                                    <p className="text-sm font-medium text-blue-100">AI Quality Score</p>
                                    <p className="text-4xl font-bold">{analysis.overall_score}<span className="text-xl text-blue-200">/100</span></p>
                                    <p className="text-sm font-semibold text-blue-200 mt-0.5">{analysis.overall_level}</p>
                                </div>

                                <button
                                    onClick={() => window.location.reload()}
                                    className="bg-white/10 hover:bg-white/20 backdrop-blur-lg border border-white/20 text-white p-2.5 rounded-xl transition-all hover:scale-105"
                                    title="Close"
                                >
                                    <X size={24} />
                                </button>
                            </div>
                        </div>

                        {/* QUICK STATS BAR */}
                        <div className="mt-6 grid grid-cols-4 gap-3">
                            <QuickStatCard icon={<Activity size={18} />} label="Programs" value={analysis.time_deviation_analysis.summary.total_programs} />
                            <QuickStatCard icon={<Target size={18} />} label="Issues Found" value={analysis.outliers.length} />
                            <QuickStatCard icon={<AlertTriangle size={18} />} label="Problems" value={analysis.problem_analysis.total_problems} />
                            <QuickStatCard icon={<TrendingUp size={18} />} label="Patterns" value={analysis.patterns.length} />
                        </div>
                    </div>
                </div>

                <div className="p-6 max-h-[70vh] overflow-y-auto bg-gray-50">

                    {/* SUMMARY & SCORE CALCULATION */}
                    <ModernSection
                        title="Analysis Summary & Score Calculation"
                        icon={<Calculator size={20} />}
                        isExpanded={expandedSections.has('summary')}
                        onToggle={() => toggleSection('summary')}
                        gradient="from-blue-500 to-blue-600"
                    >
                        <div className="space-y-6">
                            {/* Visual Score Breakdown */}
                            <div className="grid md:grid-cols-2 gap-6">
                                {/* Score Gauge */}
                                <div className={cn("relative p-6 rounded-2xl border-2", scoreColors.light, scoreColors.border)}>
                                    <div className="text-center">
                                        <div className="relative inline-block">
                                            <svg className="transform -rotate-90 w-40 h-40">
                                                <circle cx="80" cy="80" r="70" stroke="#e5e7eb" strokeWidth="12" fill="none" />
                                                <circle
                                                    cx="80"
                                                    cy="80"
                                                    r="70"
                                                    stroke="currentColor"
                                                    strokeWidth="12"
                                                    fill="none"
                                                    strokeDasharray={`${2 * Math.PI * 70}`}
                                                    strokeDashoffset={`${2 * Math.PI * 70 * (1 - analysis.overall_score / 100)}`}
                                                    className={scoreColors.text}
                                                    strokeLinecap="round"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <span className="text-4xl font-bold">{analysis.overall_score}</span>
                                                <span className="text-sm text-gray-600">out of 100</span>
                                            </div>
                                        </div>
                                        <p className="mt-4 text-xl font-bold">{analysis.overall_level}</p>
                                        <p className="text-sm text-gray-600">Process Quality Level</p>
                                    </div>
                                </div>

                                {/* Score Breakdown */}
                                <div className="space-y-3">
                                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                                        <Calculator size={18} className="text-blue-600" />
                                        Score Calculation
                                    </h4>

                                    {analysis.score_breakdown && (
                                        <>
                                            <ScoreItem label="Base Score" value={analysis.score_breakdown.base} type="base" />
                                            {analysis.score_breakdown.outliers.critical !== 0 && (
                                                <ScoreItem label="Critical Issues Penalty" value={analysis.score_breakdown.outliers.critical} type="penalty" />
                                            )}
                                            {(analysis.score_breakdown.outliers.warning !== 0 || analysis.score_breakdown.outliers.info !== 0) && (
                                                <ScoreLineInner label="Minor Parameter Penalty" value={analysis.score_breakdown.outliers.warning + analysis.score_breakdown.outliers.info} />
                                            )}
                                            {analysis.score_breakdown.time_deviation !== 0 && (
                                                <ScoreItem
                                                    label="Time Deviation Adjustment"
                                                    value={analysis.score_breakdown.time_deviation}
                                                    type={analysis.score_breakdown.time_deviation > 0 ? "bonus" : "penalty"}
                                                />
                                            )}
                                            {analysis.score_breakdown.problems !== 0 && (
                                                <ScoreItem label="Operational Issues" value={analysis.score_breakdown.problems} type="penalty" />
                                            )}
                                            {analysis.score_breakdown.consistency !== 0 && (
                                                <ScoreItem
                                                    label="Process Consistency"
                                                    value={analysis.score_breakdown.consistency}
                                                    type={analysis.score_breakdown.consistency > 0 ? "bonus" : "penalty"}
                                                />
                                            )}
                                            <div className="pt-3 border-t-2 border-gray-300">
                                                <ScoreItem label="Final AI Quality Score" value={analysis.overall_score} type="final" />
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Strengths & Warnings Grid */}
                            <div className="grid md:grid-cols-2 gap-4">
                                {analysis.strengths.length > 0 && (
                                    <HighlightBox
                                        title={`Strengths (${analysis.strengths.length})`}
                                        items={analysis.strengths}
                                        icon={<CheckCircle size={18} />}
                                        color="green"
                                    />
                                )}
                                {analysis.warnings.length > 0 && (
                                    <HighlightBox
                                        title={`Actions Required (${analysis.warnings.length})`}
                                        items={analysis.warnings}
                                        icon={<AlertTriangle size={18} />}
                                        color="amber"
                                    />
                                )}
                            </div>
                        </div>
                    </ModernSection>

                    {/* TIME DEVIATION ANALYSIS */}
                    <ModernSection
                        title="Plan vs Actual Time Analysis"
                        icon={<Clock size={20} />}
                        isExpanded={expandedSections.has('time')}
                        onToggle={() => toggleSection('time')}
                        gradient="from-purple-500 to-purple-600"
                    >
                        <div className="space-y-6">
                            {/* Time Stats Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                <MetricCard
                                    label="Total Programs"
                                    value={analysis.time_deviation_analysis.summary.total_programs.toString()}
                                    color="gray"
                                />
                                <MetricCard
                                    label="On-Time (±10%)"
                                    value={`${((analysis.time_deviation_analysis.summary.on_time_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%`}
                                    subValue={`${analysis.time_deviation_analysis.summary.on_time_count} programs`}
                                    color="green"
                                />
                                <MetricCard
                                    label="Delayed (>10%)"
                                    value={`${((analysis.time_deviation_analysis.summary.delayed_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%`}
                                    subValue={`${analysis.time_deviation_analysis.summary.delayed_count} programs`}
                                    color="red"
                                />
                                <MetricCard
                                    label="Early (<-10%)"
                                    value={`${((analysis.time_deviation_analysis.summary.early_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%`}
                                    subValue={`${analysis.time_deviation_analysis.summary.early_count} programs`}
                                    color="blue"
                                />
                                <MetricCard
                                    label="Avg Deviation"
                                    value={`${analysis.time_deviation_analysis.summary.avg_deviation_percent.toFixed(1)}%`}
                                    color="amber"
                                />
                            </div>

                            {analysis.time_deviation_analysis.insights.length > 0 && (
                                <InsightBox insights={analysis.time_deviation_analysis.insights} />
                            )}

                            {/* Performance Tables */}
                            {analysis.time_deviation_analysis.summary.worst_performers.length > 0 && (
                                <ProfessionalTable
                                    title="🔴 Worst Performers - Immediate Action Required"
                                    headers={['#', 'Program', 'Planned', 'Actual', 'Deviation', 'Params vs Avg', 'Root Causes']}
                                    rows={analysis.time_deviation_analysis.summary.worst_performers.slice(0, 10).map((prog, idx) => [
                                        (idx + 1).toString(),
                                        prog.program_name,
                                        prog.plan_time,
                                        prog.actual_time,
                                        <DeviationBadge deviation={prog.deviation_percent} seconds={prog.deviation_seconds} />,
                                        <ParameterDetails params={prog.parameters} />,
                                        <CausesList causes={prog.likely_causes} />
                                    ])}
                                    color="red"
                                />
                            )}

                            {analysis.time_deviation_analysis.summary.best_performers.length > 0 && (
                                <ProfessionalTable
                                    title="✅ Best Performers - Learn from These"
                                    headers={['#', 'Program', 'Planned', 'Actual', 'Deviation', 'Success Parameters']}
                                    rows={analysis.time_deviation_analysis.summary.best_performers.slice(0, 5).map((prog, idx) => [
                                        (idx + 1).toString(),
                                        prog.program_name,
                                        prog.plan_time,
                                        prog.actual_time,
                                        <span className="px-3 py-1.5 rounded-lg font-semibold text-xs bg-green-100 text-green-800 inline-block">
                                            {prog.deviation_percent > 0 ? '+' : ''}{prog.deviation_percent.toFixed(1)}%
                                        </span>,
                                        <ParameterDetails params={prog.parameters} isSuccess />
                                    ])}
                                    color="green"
                                />
                            )}
                        </div>
                    </ModernSection>

                    {/* PROBLEM ANALYSIS */}
                    <ModernSection
                        title="Problem Pattern Analysis"
                        icon={<Wrench size={20} />}
                        isExpanded={expandedSections.has('problems')}
                        onToggle={() => toggleSection('problems')}
                        gradient="from-red-500 to-red-600"
                    >
                        <div className="space-y-6">
                            <div className="grid grid-cols-3 gap-4">
                                <MetricCard label="Total Problems" value={analysis.problem_analysis.total_problems.toString()} color="red" />
                                <MetricCard label="Problem Categories" value={analysis.problem_analysis.patterns.length.toString()} color="amber" />
                                <MetricCard label="Time Lost" value={formatTime(analysis.problem_analysis.total_time_lost_seconds)} color="purple" />
                            </div>

                            {analysis.problem_analysis.insights.length > 0 && (
                                <InsightBox insights={analysis.problem_analysis.insights} />
                            )}

                            {analysis.problem_analysis.patterns.length > 0 ? (
                                <div className="space-y-4">
                                    {analysis.problem_analysis.patterns.map((problem, idx) => (
                                        <ProblemCard key={idx} problem={problem} index={idx} formatTime={formatTime} />
                                    ))}
                                </div>
                            ) : (
                                <EmptyStateCard
                                    icon={<CheckCircle size={48} />}
                                    title="No Problems Recorded"
                                    description="Excellent operational performance!"
                                    color="green"
                                />
                            )}
                        </div>
                    </ModernSection>

                    {/* PARAMETER CORRELATIONS */}
                    <ModernSection
                        title="Parameter Correlation Analysis"
                        icon={<BarChart3 size={20} />}
                        isExpanded={expandedSections.has('correlations')}
                        onToggle={() => toggleSection('correlations')}
                        gradient="from-indigo-500 to-indigo-600"
                    >
                        <div className="space-y-6">
                            {analysis.parameter_correlations.insights.length > 0 && (
                                <InsightBox insights={analysis.parameter_correlations.insights} />
                            )}

                            {analysis.parameter_correlations.correlations.length > 0 ? (
                                <div className="grid gap-4">
                                    {analysis.parameter_correlations.correlations.map((corr, idx) => (
                                        <CorrelationCard key={idx} correlation={corr} />
                                    ))}
                                </div>
                            ) : (
                                <EmptyStateCard
                                    icon={<Info size={48} />}
                                    title="Insufficient Data"
                                    description="Need more programs with varied parameters for correlation analysis"
                                    color="gray"
                                />
                            )}
                        </div>
                    </ModernSection>

                    {/* PREDICTIVE INSIGHTS */}
                    <ModernSection
                        title="Predictive Insights & Recommendations"
                        icon={<Zap size={20} />}
                        isExpanded={expandedSections.has('predict')}
                        onToggle={() => toggleSection('predict')}
                        gradient="from-yellow-500 to-yellow-600"
                    >
                        <div className="space-y-3">
                            {analysis.predictive_insights.length > 0 ? (
                                analysis.predictive_insights.map((insight, idx) => (
                                    <div key={idx} className="flex items-start gap-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border-l-4 border-purple-500 hover:shadow-md transition-shadow">
                                        <Zap size={20} className="text-purple-600 flex-shrink-0 mt-0.5" />
                                        <span className="text-sm font-medium text-gray-900">{insight}</span>
                                    </div>
                                ))
                            ) : (
                                <EmptyStateCard
                                    icon={<Info size={48} />}
                                    title="Insufficient Patterns"
                                    description="Not enough data for predictive analysis"
                                    color="gray"
                                />
                            )}
                        </div>
                    </ModernSection>

                </div>

                {/* MODERN FOOTER */}
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-8 py-4 rounded-b-2xl border-t border-gray-200 flex justify-between items-center">
                    <div className="flex items-center gap-6 text-xs text-gray-600">
                        <div className="flex items-center gap-1.5">
                            <Clock size={14} />
                            <span>{new Date(analysis.analyzed_at).toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Database size={14} />
                            <span>{analysis.time_deviation_analysis.summary.total_programs} programs • {analysis.patterns.length} patterns • {analysis.outliers.length} issues</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium flex items-center gap-2 text-sm">
                            <Download size={16} />
                            Export PDF
                        </button>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 text-sm"
                        >
                            Close Report
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ==================== MODERN HELPER COMPONENTS ====================

function QuickStatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
    return (
        <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="text-white/80">{icon}</div>
            <div>
                <p className="text-xs text-white/80 font-medium">{label}</p>
                <p className="text-xl font-bold text-white">{value}</p>
            </div>
        </div>
    );
}

interface ModernSectionProps {
    title: string;
    icon: React.ReactNode;
    isExpanded: boolean;
    onToggle: () => void;
    gradient: string;
    children: React.ReactNode;
}

function ModernSection({ title, icon, isExpanded, onToggle, gradient, children }: ModernSectionProps) {
    return (
        <div className="mb-6 rounded-2xl overflow-hidden shadow-lg border border-gray-200 bg-white hover:shadow-xl transition-shadow">
            <button
                onClick={onToggle}
                className={cn(
                    "w-full px-6 py-4 bg-gradient-to-r text-white transition-all flex items-center justify-between font-semibold text-left group",
                    gradient
                )}
            >
                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                        {icon}
                    </div>
                    <span className="text-lg">{title}</span>
                </div>
                <div className={cn(
                    "bg-white/20 p-1.5 rounded-lg transition-transform",
                    isExpanded && "rotate-180"
                )}>
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
            </button>
            {isExpanded && (
                <div className="p-6 bg-white animate-in fade-in slide-in-from-top-2 duration-200">
                    {children}
                </div>
            )}
        </div>
    );
}

function ScoreItem({ label, value, type }: { label: string; value: number; type: 'base' | 'penalty' | 'bonus' | 'final' }) {
    const colors = {
        base: 'text-gray-700',
        penalty: 'text-red-600',
        bonus: 'text-green-600',
        final: 'text-blue-700'
    };

    const bgColors = {
        base: 'bg-gray-50',
        penalty: 'bg-red-50',
        bonus: 'bg-green-50',
        final: 'bg-blue-50'
    };

    return (
        <div className={cn("flex items-center justify-between p-3 rounded-lg", bgColors[type])}>
            <span className="text-sm font-medium">{label}</span>
            <span className={cn("font-bold text-lg font-mono", colors[type])}>
                {type === 'penalty' && value < 0 ? '' : type === 'bonus' && value > 0 ? '+' : ''}
                {value}
            </span>
        </div>
    );
}

function HighlightBox({ title, items, icon, color }: { title: string; items: string[]; icon: React.ReactNode; color: 'green' | 'amber' }) {
    const colors = {
        green: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', iconBg: 'bg-green-100' },
        amber: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', iconBg: 'bg-amber-100' }
    };

    const c = colors[color];

    return (
        <div className={cn("border-2 rounded-xl p-5", c.bg, c.border)}>
            <h4 className={cn("font-semibold mb-3 flex items-center gap-2", c.text)}>
                <div className={cn("p-1.5 rounded-lg", c.iconBg)}>
                    {icon}
                </div>
                {title}
            </h4>
            <div className="space-y-2">
                {items.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 bg-white rounded-lg border border-gray-200 text-sm shadow-sm">
                        <span className={cn("mt-0.5", color === 'green' ? 'text-green-600' : 'text-amber-600')}>•</span>
                        <span className="text-gray-900">{item}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function MetricCard({ label, value, subValue, color }: { label: string; value: string; subValue?: string; color: string }) {
    const colors = {
        gray: 'bg-gray-50 border-gray-200 text-gray-700',
        green: 'bg-green-50 border-green-200 text-green-700',
        red: 'bg-red-50 border-red-200 text-red-700',
        blue: 'bg-blue-50 border-blue-200 text-blue-700',
        amber: 'bg-amber-50 border-amber-200 text-amber-700',
        purple: 'bg-purple-50 border-purple-200 text-purple-700'
    };

    return (
        <div className={cn("p-4 rounded-xl border-2", colors[color as keyof typeof colors] || colors.gray)}>
            <p className="text-xs font-medium text-gray-600 mb-1">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
            {subValue && <p className="text-xs text-gray-600 mt-1">{subValue}</p>}
        </div>
    );
}

function InsightBox({ insights }: { insights: string[] }) {
    return (
        <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200">
            <h4 className="font-semibold mb-3 flex items-center gap-2 text-blue-900">
                <div className="bg-blue-100 p-1.5 rounded-lg">
                    <Info size={18} className="text-blue-600" />
                </div>
                Key Insights
            </h4>
            <ul className="space-y-2">
                {insights.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                        <span className="text-blue-600 mt-0.5">✓</span>
                        <span className="text-gray-900">{insight}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ProfessionalTable({ title, headers, rows, color }: { title: string; headers: string[]; rows: any[][]; color: string }) {
    const colors = {
        red: 'bg-red-100 text-red-800 border-red-200',
        green: 'bg-green-100 text-green-800 border-green-200'
    };

    return (
        <div className="rounded-xl overflow-hidden border-2 border-gray-200 shadow-lg">
            <div className={cn("px-5 py-3 font-semibold border-b-2", colors[color as keyof typeof colors])}>
                {title}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                        <tr>
                            {headers.map((header, idx) => (
                                <th key={idx} className="px-4 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                                    {header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                        {rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                {row.map((cell, cidx) => (
                                    <td key={cidx} className="px-4 py-4 text-sm">
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function DeviationBadge({ deviation, seconds }: { deviation: number; seconds: number }) {
    const formatTime = (s: number) => {
        const h = Math.floor(Math.abs(s) / 3600);
        const m = Math.floor((Math.abs(s) % 3600) / 60);
        return `${s < 0 ? '-' : ''}${h}:${m.toString().padStart(2, '0')}`;
    };

    return (
        <div>
            <span className={cn(
                "px-3 py-1.5 rounded-lg font-bold text-xs inline-block",
                deviation > 40 ? "bg-red-100 text-red-800" :
                    deviation > 20 ? "bg-amber-100 text-amber-800" :
                        "bg-yellow-100 text-yellow-800"
            )}>
                {deviation > 0 ? '+' : ''}{deviation.toFixed(1)}%
            </span>
            <p className="text-xs text-gray-500 mt-1.5 font-medium">({formatTime(seconds)})</p>
        </div>
    );
}

function ParameterDetails({ params, isSuccess }: { params: any; isSuccess?: boolean }) {
    return (
        <div className="text-xs space-y-1.5">
            {params.rpm && (
                <div className="flex items-center gap-2 bg-gray-50 px-2 py-1.5 rounded">
                    <span className="text-gray-600 font-medium">RPM:</span>
                    <span className={`font-bold ${isSuccess ? 'text-green-700' : 'text-gray-900'}`}>{params.rpm}</span>
                    {params.rpm_vs_avg && !isSuccess && (
                        <span className={cn(
                            "text-xs font-semibold",
                            parseInt(params.rpm_vs_avg) < -20 ? "text-red-600" :
                                parseInt(params.rpm_vs_avg) < 0 ? "text-amber-600" :
                                    "text-gray-500"
                        )}>
                            ({params.rpm_vs_avg})
                        </span>
                    )}
                </div>
            )}
            {params.feed && (
                <div className="flex items-center gap-2 bg-gray-50 px-2 py-1.5 rounded">
                    <span className="text-gray-600 font-medium">Feed:</span>
                    <span className={`font-bold ${isSuccess ? 'text-green-700' : 'text-gray-900'}`}>{params.feed}</span>
                    {params.feed_vs_avg && !isSuccess && (
                        <span className={cn(
                            "text-xs font-semibold",
                            parseInt(params.feed_vs_avg) < -20 ? "text-red-600" :
                                parseInt(params.feed_vs_avg) < 0 ? "text-amber-600" :
                                    "text-gray-500"
                        )}>
                            ({params.feed_vs_avg})
                        </span>
                    )}
                </div>
            )}
            {params.depth && (
                <div className="flex items-center gap-2 bg-gray-50 px-2 py-1.5 rounded">
                    <span className="text-gray-600 font-medium">Depth:</span>
                    <span className={`font-bold ${isSuccess ? 'text-green-700' : 'text-gray-900'}`}>{params.depth}mm</span>
                </div>
            )}
        </div>
    );
}

function CausesList({ causes }: { causes: string[] }) {
    return (
        <ul className="text-xs space-y-1">
            {causes.map((cause, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-red-600 font-bold">•</span>
                    <span className="text-gray-900">{cause}</span>
                </li>
            ))}
        </ul>
    );
}

function EmptyStateCard({ icon, title, description, color }: { icon: React.ReactNode; title: string; description: string; color: string }) {
    const colors = {
        green: 'bg-green-50 border-green-200',
        gray: 'bg-gray-50 border-gray-200'
    };

    return (
        <div className={cn("p-8 text-center rounded-xl border-2", colors[color as keyof typeof colors])}>
            <div className="flex justify-center mb-3">{icon}</div>
            <p className="font-bold text-gray-900 text-lg">{title}</p>
            <p className="text-sm text-gray-600 mt-1">{description}</p>
        </div>
    );
}

function ProblemCard({ problem, index, formatTime }: { problem: any; index: number; formatTime: (s: number) => string }) {
    return (
        <div className="rounded-xl overflow-hidden border-2 border-red-200 hover:shadow-lg transition-shadow">
            <div className="bg-gradient-to-r from-red-100 to-red-50 px-5 py-4 border-b-2 border-red-200">
                <div className="flex items-start justify-between">
                    <div>
                        <span className="inline-block px-2 py-1 bg-red-600 text-white text-xs font-bold rounded mb-2">
                            PROBLEM #{index + 1}
                        </span>
                        <h5 className="font-bold text-red-900 text-lg">{problem.problem_description}</h5>
                        <div className="flex items-center gap-4 mt-2 text-xs text-red-700">
                            <span className="font-semibold">Occurred: {problem.occurrence_count}×</span>
                            <span>Avg Impact: +{problem.avg_time_impact_percent.toFixed(1)}%</span>
                            <span>Time Lost: {formatTime(problem.total_time_lost_seconds)}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div className="p-5 bg-white grid md:grid-cols-2 gap-5">
                <div>
                    <h6 className="font-semibold text-sm mb-3 text-gray-900">Affected Operations:</h6>
                    <div className="flex flex-wrap gap-2">
                        {problem.affected_operations.map((op: string, oidx: number) => (
                            <span key={oidx} className="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-lg text-xs font-semibold">
                                {op}
                            </span>
                        ))}
                    </div>
                    {(problem.common_parameters.avg_rpm || problem.common_parameters.avg_feed || problem.common_parameters.avg_depth) && (
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <h6 className="font-semibold text-xs mb-2 text-gray-700">Common Parameters:</h6>
                            <div className="text-xs space-y-1">
                                {problem.common_parameters.avg_rpm && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Avg RPM:</span>
                                        <span className="font-bold text-gray-900">{problem.common_parameters.avg_rpm}</span>
                                    </div>
                                )}
                                {problem.common_parameters.avg_feed && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Avg Feed:</span>
                                        <span className="font-bold text-gray-900">{problem.common_parameters.avg_feed}</span>
                                    </div>
                                )}
                                {problem.common_parameters.avg_depth && (
                                    <div className="flex justify-between">
                                        <span className="text-gray-600">Avg Depth:</span>
                                        <span className="font-bold text-gray-900">{problem.common_parameters.avg_depth}mm</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <div>
                    <h6 className="font-semibold text-sm mb-3 text-gray-900 flex items-center gap-2">
                        <Lightbulb size={16} className="text-yellow-600" />
                        Recommended Actions:
                    </h6>
                    <ul className="space-y-2">
                        {problem.recommendations.map((rec: string, ridx: number) => (
                            <li key={ridx} className="flex items-start gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200 text-sm">
                                <CheckCircle size={14} className="text-blue-600 flex-shrink-0 mt-0.5" />
                                <span className="text-gray-900">{rec}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}

function CorrelationCard({ correlation }: { correlation: any }) {
    const typeColors = {
        POSITIVE: { bg: 'bg-green-100', text: 'text-green-800', badge: 'bg-green-600', border: 'border-green-200' },
        NEGATIVE: { bg: 'bg-red-100', text: 'text-red-800', badge: 'bg-red-600', border: 'border-red-200' },
        NEUTRAL: { bg: 'bg-gray-100', text: 'text-gray-800', badge: 'bg-gray-600', border: 'border-gray-200' }
    };

    const colors = typeColors[correlation.correlation_type as keyof typeof typeColors];

    return (
        <div className={cn("rounded-xl overflow-hidden border-2", colors.border)}>
            <div className={cn("px-5 py-3 flex items-center justify-between", colors.bg)}>
                <span className={cn("font-bold text-lg", colors.text)}>{correlation.parameter}</span>
                <div className="flex items-center gap-3">
                    <span className={cn("px-3 py-1 rounded-lg text-xs font-bold text-white", colors.badge)}>
                        {correlation.correlation_type}
                    </span>
                    <span className="text-xs font-semibold">Confidence: {correlation.confidence}%</span>
                </div>
            </div>
            <div className="p-5 bg-white space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                    <div>
                        <p className="font-semibold text-sm mb-2 text-gray-700">Impact:</p>
                        <p className="text-sm text-gray-900">{correlation.impact_description}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-sm mb-2 text-blue-700 flex items-center gap-1">
                            <Lightbulb size={14} />
                            Recommendation:
                        </p>
                        <p className="text-sm text-gray-900">{correlation.recommendation}</p>
                    </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div>
                        <p className="text-xs text-gray-600 mb-1">Optimal Range:</p>
                        <p className="font-bold text-green-700">{correlation.optimal_range}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-600 mb-1">Current Usage:</p>
                        <p className="font-bold text-gray-900">{correlation.current_usage}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ScoreLineInner({ label, value }: { label: string; value: number }) {
    return (
        <div className="flex justify-between items-center text-sm py-1 font-medium">
            <span className="text-gray-600">{label}</span>
            <span className={cn("font-mono font-bold", value >= 0 ? "text-emerald-600" : "text-red-500")}>
                {value >= 0 ? '+' : ''}{value}
            </span>
        </div>
    );
}
