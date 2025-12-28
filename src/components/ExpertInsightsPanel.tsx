import { Brain, AlertTriangle, CheckCircle, Info, TrendingUp, Lightbulb, AlertCircle, ChevronDown, ChevronUp, Calculator, Database, Target, Clock, Wrench, BarChart3, Zap } from 'lucide-react';
import { cn } from '../lib/utils';
import type { PatternBasedAnalysis } from '../lib/pattern-based-expert';
import { useState } from 'react';

interface ExpertInsightsPanelProps {
    analysis: PatternBasedAnalysis | null;
    loading?: boolean;
}

export function ExpertInsightsPanel({ analysis, loading }: ExpertInsightsPanelProps) {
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
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 shadow-2xl">
                    <div className="flex items-center gap-3">
                        <Brain className="animate-pulse text-blue-600" size={32} />
                        <div>
                            <h3 className="text-xl font-semibold">Analyzing...</h3>
                            <p className="text-gray-600">Comprehensive expert analysis in progress</p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!analysis) return null;

    const getScoreColor = (score: number) => {
        if (score >= 85) return 'text-emerald-600 bg-emerald-100';
        if (score >= 70) return 'text-blue-600 bg-blue-100';
        if (score >= 50) return 'text-amber-600 bg-amber-100';
        return 'text-red-600 bg-red-100';
    };

    const formatTime = (seconds: number) => {
        const h = Math.floor(Math.abs(seconds) / 3600);
        const m = Math.floor((Math.abs(seconds) % 3600) / 60);
        const s = Math.floor(Math.abs(seconds) % 60);
        return `${seconds < 0 ? '-' : ''}${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-lg max-w-7xl w-full my-8 shadow-2xl">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-lg sticky top-0 z-10">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Brain size={32} />
                            <div>
                                <h2 className="text-2xl font-bold">Expert Analysis - Comprehensive Report</h2>
                                <p className="text-blue-100">Complete analysis of {analysis.time_deviation_analysis.summary.total_programs} programs with full calculation details</p>
                            </div>
                        </div>
                        <div className={cn("px-6 py-3 rounded-lg font-bold text-2xl", getScoreColor(analysis.overall_score))}>
                            {analysis.overall_score}/100
                        </div>
                    </div>
                </div>

                <div className="p-6 max-h-[75vh] overflow-y-auto">

                    {/* SECTION 1: SUMMARY & CALCULATION */}
                    <Section
                        title="📊 Analysis Summary & Score Calculation"
                        isExpanded={expandedSections.has('summary')}
                        onToggle={() => toggleSection('summary')}
                        icon={<Calculator size={24} />}
                    >
                        <div className="space-y-4">
                            <div className="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border-l-4 border-blue-500">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="font-semibold text-lg">Overall Performance Level</h3>
                                        <p className="text-3xl font-bold text-blue-700 mt-2">{analysis.overall_level}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm text-gray-600">Final Score</p>
                                        <p className="text-4xl font-bold text-blue-700">{analysis.overall_score}<span className="text-xl">/100</span></p>
                                    </div>
                                </div>
                            </div>

                            {/* Score Calculation */}
                            <div className="border rounded-lg overflow-hidden">
                                <div className="bg-gray-100 px-4 py-2 font-semibold flex items-center gap-2">
                                    <Calculator size={18} />
                                    Score Calculation Formula & Breakdown
                                </div>
                                <div className="p-4 space-y-3 text-sm">
                                    <div className="p-3 bg-blue-50 rounded border border-blue-200">
                                        <p className="font-mono text-xs mb-2">Score = 100 - (Critical×12) - (Warning×6) - (Info×2) - TimeDevPenalty + Bonuses</p>
                                    </div>

                                    <div className="flex justify-between items-center pb-2 border-b">
                                        <span className="font-semibold">Base Score</span>
                                        <span className="font-mono font-semibold text-lg">100</span>
                                    </div>

                                    <div className="space-y-1 text-red-600">
                                        <div className="flex justify-between items-center">
                                            <span>Critical Issues ({analysis.outliers.filter(o => o.severity === 'CRITICAL').length}) × 12 points</span>
                                            <span className="font-mono font-semibold">-{analysis.outliers.filter(o => o.severity === 'CRITICAL').length * 12}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span>Warnings ({analysis.outliers.filter(o => o.severity === 'WARNING').length}) × 6 points</span>
                                            <span className="font-mono font-semibold">-{analysis.outliers.filter(o => o.severity === 'WARNING').length * 6}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span>Info Issues ({analysis.outliers.filter(o => o.severity === 'INFO').length}) × 2 points</span>
                                            <span className="font-mono font-semibold">-{analysis.outliers.filter(o => o.severity === 'INFO').length * 2}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span>Time Deviation Penalty (Avg: {analysis.time_deviation_analysis.summary.avg_deviation_percent.toFixed(1)}%)</span>
                                            <span className="font-mono font-semibold">
                                                -{analysis.time_deviation_analysis.summary.avg_deviation_percent > 30 ? 15 :
                                                    analysis.time_deviation_analysis.summary.avg_deviation_percent > 20 ? 10 :
                                                        analysis.time_deviation_analysis.summary.avg_deviation_percent > 10 ? 5 : 0}
                                            </span>
                                        </div>
                                    </div>

                                    {analysis.time_deviation_analysis.summary.avg_deviation_percent < 5 && (
                                        <div className="flex justify-between items-center text-green-600">
                                            <span>✓ Time Accuracy Bonus (&lt;5% avg deviation)</span>
                                            <span className="font-mono font-semibold">+10</span>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center pt-2 border-t font-bold text-lg">
                                        <span>Final Calculated Score</span>
                                        <span className="font-mono text-2xl">{analysis.overall_score}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Data Stats */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                <StatCard label="Programs Analyzed" value={analysis.time_deviation_analysis.summary.total_programs} color="blue" />
                                <StatCard label="Pattern Groups Found" value={analysis.patterns.length} color="green" />
                                <StatCard label="Total Issues" value={analysis.outliers.length} color="amber" />
                                <StatCard label="Problems Logged" value={analysis.problem_analysis.total_problems} color="purple" />
                            </div>

                            {/* Strengths & Warnings */}
                            <div className="grid md:grid-cols-2 gap-4">
                                {analysis.strengths.length > 0 && (
                                    <div className="border rounded-lg p-4 bg-green-50">
                                        <h4 className="font-semibold mb-2 flex items-center gap-2 text-green-700">
                                            <CheckCircle size={18} />
                                            Strengths Identified ({analysis.strengths.length})
                                        </h4>
                                        <div className="space-y-2">
                                            {analysis.strengths.map((strength, idx) => (
                                                <div key={idx} className="flex items-start gap-2 p-2 bg-white rounded border-l-2 border-green-500 text-sm">
                                                    <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={14} />
                                                    <span>{strength}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {analysis.warnings.length > 0 && (
                                    <div className="border rounded-lg p-4 bg-amber-50">
                                        <h4 className="font-semibold mb-2 flex items-center gap-2 text-amber-700">
                                            <AlertTriangle size={18} />
                                            Action Required ({analysis.warnings.length})
                                        </h4>
                                        <div className="space-y-2">
                                            {analysis.warnings.map((warning, idx) => (
                                                <div key={idx} className="flex items-start gap-2 p-2 bg-white rounded border-l-2 border-amber-500 text-sm">
                                                    <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={14} />
                                                    <span>{warning}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Section>

                    {/* SECTION 2: TIME DEVIATION */}
                    <Section
                        title="⏱️ Plan vs Actual Time Analysis (Complete Data)"
                        isExpanded={expandedSections.has('time')}
                        onToggle={() => toggleSection('time')}
                        icon={<Clock size={24} />}
                    >
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                <StatCard label="Total Programs" value={analysis.time_deviation_analysis.summary.total_programs} color="gray" />
                                <StatCard
                                    label="On-Time (±10%)"
                                    value={`${analysis.time_deviation_analysis.summary.on_time_count} (${((analysis.time_deviation_analysis.summary.on_time_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%)`}
                                    color="green"
                                />
                                <StatCard
                                    label="Delayed (>10%)"
                                    value={`${analysis.time_deviation_analysis.summary.delayed_count} (${((analysis.time_deviation_analysis.summary.delayed_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%)`}
                                    color="red"
                                />
                                <StatCard
                                    label="Early (<-10%)"
                                    value={`${analysis.time_deviation_analysis.summary.early_count} (${((analysis.time_deviation_analysis.summary.early_count / analysis.time_deviation_analysis.summary.total_programs) * 100).toFixed(0)}%)`}
                                    color="blue"
                                />
                                <StatCard label="Avg Deviation" value={`${analysis.time_deviation_analysis.summary.avg_deviation_percent.toFixed(1)}%`} color="amber" />
                            </div>

                            {analysis.time_deviation_analysis.insights.length > 0 && (
                                <InsightBox title="Key Time Analysis Insights" insights={analysis.time_deviation_analysis.insights} />
                            )}

                            {/* Worst Performers */}
                            {analysis.time_deviation_analysis.summary.worst_performers.length > 0 && (
                                <DataTable
                                    title="🔴 Worst Performers - Need Immediate Action"
                                    color="red"
                                    headers={['#', 'Program', 'Plan Time', 'Actual Time', 'Deviation', 'Parameters vs Avg', 'Root Causes']}
                                    rows={analysis.time_deviation_analysis.summary.worst_performers.slice(0, 10).map((prog, idx) => [
                                        (idx + 1).toString(),
                                        prog.program_name,
                                        prog.plan_time,
                                        prog.actual_time,
                                        <DeviationBadge deviation={prog.deviation_percent} seconds={prog.deviation_seconds} />,
                                        <ParameterDetails params={prog.parameters} />,
                                        <CausesList causes={prog.likely_causes} />
                                    ])}
                                />
                            )}

                            {/* Best Performers */}
                            {analysis.time_deviation_analysis.summary.best_performers.length > 0 && (
                                <DataTable
                                    title="✅ Best Performers - Learn from These Parameters"
                                    color="green"
                                    headers={['#', 'Program', 'Plan', 'Actual', 'Deviation', 'Success Parameters']}
                                    rows={analysis.time_deviation_analysis.summary.best_performers.slice(0, 5).map((prog, idx) => [
                                        (idx + 1).toString(),
                                        prog.program_name,
                                        prog.plan_time,
                                        prog.actual_time,
                                        <span className="px-2 py-1 rounded font-semibold text-xs bg-green-200 text-green-800">
                                            {prog.deviation_percent > 0 ? '+' : ''}{prog.deviation_percent.toFixed(1)}%
                                        </span>,
                                        <ParameterDetails params={prog.parameters} isSuccess />
                                    ])}
                                />
                            )}
                        </div>
                    </Section>

                    {/* SECTION 3: PROBLEM PATTERNS */}
                    <Section
                        title="⚠️ Problem Pattern Analysis & Impact"
                        isExpanded={expandedSections.has('problems')}
                        onToggle={() => toggleSection('problems')}
                        icon={<Wrench size={24} />}
                    >
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                <StatCard label="Total Problems" value={analysis.problem_analysis.total_problems} color="red" />
                                <StatCard label="Problem Categories" value={analysis.problem_analysis.patterns.length} color="amber" />
                                <StatCard
                                    label="Total Time Lost"
                                    value={formatTime(analysis.problem_analysis.total_time_lost_seconds)}
                                    color="purple"
                                />
                            </div>

                            {analysis.problem_analysis.insights.length > 0 && (
                                <InsightBox title="Problem Analysis Insights" insights={analysis.problem_analysis.insights} />
                            )}

                            {analysis.problem_analysis.patterns.length > 0 ? (
                                analysis.problem_analysis.patterns.map((problem, idx) => (
                                    <div key={idx} className="border rounded-lg overflow-hidden">
                                        <div className="bg-red-100 px-4 py-3 flex items-center justify-between">
                                            <div>
                                                <span className="font-bold text-red-800">#{idx + 1}: {problem.problem_description}</span>
                                                <p className="text-xs text-red-700 mt-1">
                                                    Occurred {problem.occurrence_count}× • Avg Impact: +{problem.avg_time_impact_percent.toFixed(1)}% •
                                                    Time Lost: {formatTime(problem.total_time_lost_seconds)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="p-4 bg-white">
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <div>
                                                    <h5 className="font-semibold text-sm mb-2">Affected Operations:</h5>
                                                    <div className="flex flex-wrap gap-2">
                                                        {problem.affected_operations.map((op, oidx) => (
                                                            <span key={oidx} className="px-2 py-1 bg-amber-100 text-amber-800 rounded text-xs font-medium">
                                                                {op}
                                                            </span>
                                                        ))}
                                                    </div>

                                                    {(problem.common_parameters.avg_rpm || problem.common_parameters.avg_feed || problem.common_parameters.avg_depth) && (
                                                        <div className="mt-3">
                                                            <h5 className="font-semibold text-sm mb-2">Common Parameters When Problem Occurs:</h5>
                                                            <div className="text-sm space-y-1 bg-gray-50 p-2 rounded">
                                                                {problem.common_parameters.avg_rpm && (
                                                                    <div><span className="text-gray-600">Avg RPM:</span> <span className="font-semibold">{problem.common_parameters.avg_rpm}</span></div>
                                                                )}
                                                                {problem.common_parameters.avg_feed && (
                                                                    <div><span className="text-gray-600">Avg Feed:</span> <span className="font-semibold">{problem.common_parameters.avg_feed}</span></div>
                                                                )}
                                                                {problem.common_parameters.avg_depth && (
                                                                    <div><span className="text-gray-600">Avg Depth:</span> <span className="font-semibold">{problem.common_parameters.avg_depth}mm</span></div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                    <h5 className="font-semibold text-sm mb-2">💡 Recommended Actions:</h5>
                                                    <ul className="space-y-1 text-sm">
                                                        {problem.recommendations.map((rec, ridx) => (
                                                            <li key={ridx} className="flex items-start gap-2">
                                                                <Lightbulb size={14} className="text-yellow-600 flex-shrink-0 mt-0.5" />
                                                                <span>{rec}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center bg-green-50 rounded-lg border border-green-200">
                                    <CheckCircle size={48} className="mx-auto text-green-600 mb-2" />
                                    <p className="font-semibold text-green-800">No Problems Recorded</p>
                                    <p className="text-sm text-green-700">Excellent operational performance!</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 4: PARAMETER OUTLIERS */}
                    <Section
                        title="🎯 Parameter Issues & Outliers Detected"
                        isExpanded={expandedSections.has('outliers')}
                        onToggle={() => toggleSection('outliers')}
                        icon={<Target size={24} />}
                    >
                        <div className="space-y-4">
                            <div className="grid grid-cols-3 gap-3">
                                <StatCard
                                    label="Critical Issues"
                                    value={analysis.outliers.filter(o => o.severity === 'CRITICAL').length}
                                    color="red"
                                />
                                <StatCard
                                    label="Warnings"
                                    value={analysis.outliers.filter(o => o.severity === 'WARNING').length}
                                    color="amber"
                                />
                                <StatCard
                                    label="Info"
                                    value={analysis.outliers.filter(o => o.severity === 'INFO').length}
                                    color="blue"
                                />
                            </div>

                            {analysis.outliers.length > 0 ? (
                                <div className="space-y-3">
                                    {analysis.outliers.slice(0, 20).map((outlier, idx) => (
                                        <div key={idx} className={cn(
                                            "p-4 rounded-lg border-l-4",
                                            outlier.severity === 'CRITICAL' ? "border-red-500 bg-red-50" :
                                                outlier.severity === 'WARNING' ? "border-amber-500 bg-amber-50" :
                                                    "border-blue-500 bg-blue-50"
                                        )}>
                                            <div className="flex items-start gap-3">
                                                {outlier.severity === 'CRITICAL' ? <AlertCircle className="text-red-600 mt-1" size={20} /> :
                                                    outlier.severity === 'WARNING' ? <AlertTriangle className="text-amber-600 mt-1" size={20} /> :
                                                        <Info className="text-blue-600 mt-1" size={20} />}

                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className="font-semibold">{outlier.parameter}</span>
                                                        <span className={cn(
                                                            "px-2 py-0.5 rounded text-xs font-bold",
                                                            outlier.severity === 'CRITICAL' ? 'bg-red-600 text-white' :
                                                                outlier.severity === 'WARNING' ? 'bg-amber-600 text-white' :
                                                                    'bg-blue-600 text-white'
                                                        )}>
                                                            {outlier.severity}
                                                        </span>
                                                        <span className="text-xs text-gray-500">Row ID: {outlier.row_id}</span>
                                                    </div>

                                                    <p className="text-sm mb-2">{outlier.explanation}</p>

                                                    <div className="grid grid-cols-3 gap-2 text-xs bg-white p-2 rounded border mb-2">
                                                        <div>
                                                            <span className="text-gray-600">Actual Value:</span>
                                                            <p className="font-bold text-red-700">{outlier.actual_value}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-600">Expected Value:</span>
                                                            <p className="font-bold text-green-700">{outlier.expected_value}</p>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-600">Deviation:</span>
                                                            <p className="font-bold text-amber-700">{outlier.deviation_percent}%</p>
                                                        </div>
                                                    </div>

                                                    <div className="bg-white p-2 rounded border">
                                                        <p className="text-xs font-semibold text-blue-700 mb-1">💡 Suggestion:</p>
                                                        <p className="text-xs">{outlier.suggestion}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center bg-green-50 rounded-lg border border-green-200">
                                    <CheckCircle size={48} className="mx-auto text-green-600 mb-2" />
                                    <p className="font-semibold text-green-800">No Parameter Issues Detected</p>
                                    <p className="text-sm text-green-700">All parameters are within acceptable ranges!</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 5: PARAMETER CORRELATIONS */}
                    <Section
                        title="🔗 Parameter Correlation Analysis"
                        isExpanded={expandedSections.has('correlations')}
                        onToggle={() => toggleSection('correlations')}
                        icon={<BarChart3 size={24} />}
                    >
                        <div className="space-y-4">
                            {analysis.parameter_correlations.insights.length > 0 && (
                                <InsightBox title="Correlation Insights" insights={analysis.parameter_correlations.insights} />
                            )}

                            {analysis.parameter_correlations.correlations.length > 0 ? (
                                <div className="space-y-4">
                                    {analysis.parameter_correlations.correlations.map((corr, idx) => (
                                        <div key={idx} className="border rounded-lg overflow-hidden">
                                            <div className={cn(
                                                "px-4 py-3 font-semibold flex items-center justify-between",
                                                corr.correlation_type === 'POSITIVE' ? "bg-green-100 text-green-800" :
                                                    corr.correlation_type === 'NEGATIVE' ? "bg-red-100 text-red-800" :
                                                        "bg-gray-100 text-gray-800"
                                            )}>
                                                <span>{corr.parameter}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className={cn(
                                                        "px-2 py-1 rounded text-xs font-bold",
                                                        corr.correlation_type === 'POSITIVE' ? "bg-green-600 text-white" :
                                                            corr.correlation_type === 'NEGATIVE' ? "bg-red-600 text-white" :
                                                                "bg-gray-600 text-white"
                                                    )}>
                                                        {corr.correlation_type}
                                                    </span>
                                                    <span className="text-xs">Confidence: {corr.confidence}%</span>
                                                </div>
                                            </div>
                                            <div className="p-4 bg-white space-y-3">
                                                <div className="grid md:grid-cols-2 gap-4 text-sm">
                                                    <div>
                                                        <p className="font-semibold mb-1">Impact:</p>
                                                        <p className="text-gray-700">{corr.impact_description}</p>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold mb-1">💡 Recommendation:</p>
                                                        <p className="text-blue-700">{corr.recommendation}</p>
                                                    </div>
                                                </div>
                                                <div className="grid md:grid-cols-2 gap-4 text-sm bg-gray-50 p-3 rounded">
                                                    <div>
                                                        <p className="text-gray-600 text-xs">Optimal Range:</p>
                                                        <p className="font-semibold text-green-700">{corr.optimal_range}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-gray-600 text-xs">Current Usage:</p>
                                                        <p className="font-semibold">{corr.current_usage}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-6 text-center bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Insufficient data for correlation analysis</p>
                                    <p className="text-sm text-gray-500">Need more programs with varied parameters</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 6: ROOT CAUSES */}
                    <Section
                        title="🔍 Root Cause Analysis"
                        isExpanded={expandedSections.has('root')}
                        onToggle={() => toggleSection('root')}
                        icon={<Database size={24} />}
                    >
                        <div className="space-y-4">
                            {analysis.root_causes.length > 0 ? (
                                analysis.root_causes.map((root, idx) => (
                                    <div key={idx} className="border rounded-lg overflow-hidden">
                                        <div className="bg-purple-100 px-4 py-3">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-purple-800">{root.issue}</span>
                                                <div className="flex gap-3 text-sm">
                                                    <span>Frequency: <strong>{root.frequency}</strong></span>
                                                    <span>Avg Impact: <strong>{root.avg_impact_percent.toFixed(1)}%</strong></span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-4 bg-white space-y-4">
                                            <div>
                                                <h5 className="font-semibold mb-2">Identified Root Causes:</h5>
                                                {root.root_causes.map((cause, cidx) => (
                                                    <div key={cidx} className="mb-3 p-3 bg-red-50 rounded border border-red-200">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <span className="font-semibold">{cause.cause}</span>
                                                            <span className="text-xs bg-red-600 text-white px-2 py-1 rounded">
                                                                Confidence: {cause.confidence.toFixed(0)}%
                                                            </span>
                                                        </div>
                                                        <div className="text-sm">
                                                            <p className="font-semibold text-xs mb-1">Evidence:</p>
                                                            <ul className="space-y-1">
                                                                {cause.evidence.map((ev, eidx) => (
                                                                    <li key={eidx} className="flex items-start gap-2">
                                                                        <span className="text-red-600">•</span>
                                                                        <span>{ev}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="p-3 bg-green-50 rounded border border-green-200">
                                                <h5 className="font-semibold mb-2 text-green-800">✅ Corrective Actions:</h5>
                                                <ul className="space-y-1 text-sm">
                                                    {root.corrective_actions.map((action, aidx) => (
                                                        <li key={aidx} className="flex items-start gap-2">
                                                            <CheckCircle size={14} className="text-green-600 flex-shrink-0 mt-0.5" />
                                                            <span>{action}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">No critical root causes identified</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 7: BEST PRACTICES */}
                    <Section
                        title="💡 Best Practices & Optimization Opportunities"
                        isExpanded={expandedSections.has('best')}
                        onToggle={() => toggleSection('best')}
                        icon={<Lightbulb size={24} />}
                    >
                        <div className="space-y-4">
                            {analysis.best_practices.length > 0 ? (
                                analysis.best_practices.map((practice, idx) => (
                                    <div key={idx} className="border rounded-lg overflow-hidden">
                                        <div className="bg-yellow-100 px-4 py-3">
                                            <span className="font-bold text-yellow-800">{practice.context}</span>
                                        </div>
                                        <div className="p-4 bg-white">
                                            <div className="grid md:grid-cols-2 gap-4 mb-3">
                                                <div className="p-3 bg-gray-50 rounded">
                                                    <p className="text-xs text-gray-600">Current Average</p>
                                                    <p className="text-2xl font-bold text-gray-700">{practice.current_value}</p>
                                                    <p className="text-xs text-gray-500">{practice.parameter}</p>
                                                </div>
                                                <div className="p-3 bg-green-50 rounded border border-green-300">
                                                    <p className="text-xs text-gray-600">Recommended Value</p>
                                                    <p className="text-2xl font-bold text-green-700">{practice.recommended_value}</p>
                                                    <p className="text-xs text-green-600">{practice.parameter}</p>
                                                </div>
                                            </div>
                                            <div className="p-3 bg-blue-50 rounded border border-blue-200">
                                                <p className="text-sm font-semibold text-blue-800 mb-1">Improvement Potential:</p>
                                                <p className="text-sm">{practice.improvement_potential}</p>
                                                <p className="text-xs text-gray-600 mt-2">Based on: {practice.based_on}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center bg-green-50 rounded-lg border border-green-200">
                                    <CheckCircle size={48} className="mx-auto text-green-600 mb-2" />
                                    <p className="font-semibold text-green-800">No Improvement Opportunities Found</p>
                                    <p className="text-sm text-green-700">Current parameters are already optimal!</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 8: PREDICTIVE INSIGHTS */}
                    <Section
                        title="🔮 Predictive Insights & Future Recommendations"
                        isExpanded={expandedSections.has('predict')}
                        onToggle={() => toggleSection('predict')}
                        icon={<Zap size={24} />}
                    >
                        <div className="space-y-3">
                            {analysis.predictive_insights.length > 0 ? (
                                analysis.predictive_insights.map((insight, idx) => (
                                    <div key={idx} className="flex items-start gap-3 p-3 bg-purple-50 rounded border-l-4 border-purple-500">
                                        <Zap size={20} className="text-purple-600 flex-shrink-0 mt-0.5" />
                                        <span className="text-sm">{insight}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="p-6 text-center bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">Insufficient patterns for predictions</p>
                                </div>
                            )}
                        </div>
                    </Section>

                    {/* SECTION 9: PATTERN DETAILS */}
                    <Section
                        title="📈 Statistical Pattern Analysis Details"
                        isExpanded={expandedSections.has('patterns')}
                        onToggle={() => toggleSection('patterns')}
                        icon={<TrendingUp size={24} />}
                    >
                        <div className="space-y-3">
                            {analysis.patterns.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {analysis.patterns.map((pattern, idx) => (
                                        <div key={idx} className="border rounded-lg p-3 bg-gray-50">
                                            <h5 className="font-semibold mb-2">
                                                {pattern.category} {pattern.method && `- ${pattern.method}`} {pattern.toolType && `(${pattern.toolType})`}
                                            </h5>
                                            <div className="text-xs space-y-1.5">
                                                <div className="flex justify-between bg-white p-2 rounded">
                                                    <span className="text-gray-600">RPM:</span>
                                                    <span className="font-semibold">
                                                        {pattern.rpm_stats.avg} ± {pattern.rpm_stats.stdDev}
                                                        <span className="text-gray-500 text-[10px] ml-1">
                                                            ({pattern.rpm_stats.min}-{pattern.rpm_stats.max})
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="flex justify-between bg-white p-2 rounded">
                                                    <span className="text-gray-600">Feed:</span>
                                                    <span className="font-semibold">
                                                        {pattern.feed_stats.avg} ± {pattern.feed_stats.stdDev}
                                                        <span className="text-gray-500 text-[10px] ml-1">
                                                            ({pattern.feed_stats.min}-{pattern.feed_stats.max})
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="flex justify-between bg-white p-2 rounded">
                                                    <span className="text-gray-600">Time Accuracy:</span>
                                                    <span className={cn(
                                                        "font-semibold",
                                                        pattern.time_accuracy < 10 ? "text-green-600" :
                                                            pattern.time_accuracy < 20 ? "text-amber-600" :
                                                                "text-red-600"
                                                    )}>
                                                        {pattern.time_accuracy.toFixed(1)}% deviation
                                                    </span>
                                                </div>
                                                <div className="flex justify-between bg-blue-50 p-2 rounded border border-blue-200">
                                                    <span className="text-gray-600">Sample Count:</span>
                                                    <span className="font-semibold text-blue-700">{pattern.sample_count} programs</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-6 text-center bg-gray-50 rounded-lg">
                                    <p className="text-gray-600">No patterns found</p>
                                </div>
                            )}
                        </div>
                    </Section>

                </div>

                {/* Footer */}
                <div className="bg-gray-50 px-6 py-4 rounded-b-lg border-t flex justify-between items-center sticky bottom-0">
                    <div>
                        <p className="text-xs text-gray-500">
                            Analysis completed: {new Date(analysis.analyzed_at).toLocaleString('id-ID')}
                        </p>
                        <p className="text-xs text-gray-500">
                            Data analyzed: {analysis.time_deviation_analysis.summary.total_programs} programs, {analysis.patterns.length} patterns, {analysis.outliers.length} issues, {analysis.problem_analysis.total_problems} problems
                        </p>
                    </div>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        Close Analysis
                    </button>
                </div>
            </div>
        </div>
    );
}

// Helper Components

interface SectionProps {
    title: string;
    isExpanded: boolean;
    onToggle: () => void;
    icon?: React.ReactNode;
    children: React.ReactNode;
}

function Section({ title, isExpanded, onToggle, icon, children }: SectionProps) {
    return (
        <div className="mb-4 border rounded-lg overflow-hidden shadow-sm">
            <button
                onClick={onToggle}
                className="w-full px-4 py-3 bg-gradient-to-r from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200 transition-colors flex items-center justify-between font-semibold text-left"
            >
                <div className="flex items-center gap-2">
                    {icon}
                    <span>{title}</span>
                </div>
                {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            {isExpanded && (
                <div className="p-4 bg-white">
                    {children}
                </div>
            )}
        </div>
    );
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
    const colorClasses = {
        blue: 'bg-blue-50 border-blue-200 text-blue-700',
        green: 'bg-green-50 border-green-200 text-green-700',
        amber: 'bg-amber-50 border-amber-200 text-amber-700',
        red: 'bg-red-50 border-red-200 text-red-700',
        purple: 'bg-purple-50 border-purple-200 text-purple-700',
        gray: 'bg-gray-50 border-gray-200 text-gray-700',
    };

    return (
        <div className={cn("p-3 rounded-lg border", colorClasses[color as keyof typeof colorClasses] || colorClasses.gray)}>
            <p className="text-xs text-gray-600">{label}</p>
            <p className="text-xl font-bold">{value}</p>
        </div>
    );
}

function InsightBox({ title, insights }: { title: string; insights: string[] }) {
    return (
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Info size={18} className="text-blue-600" />
                {title}
            </h4>
            <ul className="space-y-1 text-sm">
                {insights.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                        <span className="text-blue-600">•</span>
                        <span>{insight}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function DataTable({ title, color, headers, rows }: {
    title: string;
    color: string;
    headers: string[];
    rows: any[][];
}) {
    const colorClasses = {
        red: 'bg-red-100 text-red-800',
        green: 'bg-green-100 text-green-800',
        amber: 'bg-amber-100 text-amber-800',
    };

    return (
        <div className="border rounded-lg overflow-hidden">
            <div className={cn("px-4 py-2 font-semibold", colorClasses[color as keyof typeof colorClasses] || 'bg-gray-100')}>
                {title}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            {headers.map((header, idx) => (
                                <th key={idx} className="px-3 py-2 text-left font-semibold">{header}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, idx) => (
                            <tr key={idx} className="border-t hover:bg-gray-50">
                                {row.map((cell, cidx) => (
                                    <td key={cidx} className="px-3 py-3">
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
                "px-2 py-1 rounded font-semibold text-xs inline-block",
                deviation > 40 ? "bg-red-200 text-red-800" :
                    deviation > 20 ? "bg-amber-200 text-amber-800" :
                        "bg-yellow-200 text-yellow-800"
            )}>
                {deviation > 0 ? '+' : ''}{deviation.toFixed(1)}%
            </span>
            <p className="text-xs text-gray-500 mt-1">({formatTime(seconds)})</p>
        </div>
    );
}

function ParameterDetails({ params, isSuccess }: { params: any; isSuccess?: boolean }) {
    const color = isSuccess ? "text-green" : "text-gray";

    return (
        <div className="text-xs space-y-1">
            {params.rpm && (
                <div className="flex items-center gap-1">
                    <span className="text-gray-600">RPM:</span>
                    <span className={`font-semibold ${isSuccess ? 'text-green-700' : ''}`}>{params.rpm}</span>
                    {params.rpm_vs_avg && !isSuccess && (
                        <span className={cn(
                            "text-xs",
                            parseInt(params.rpm_vs_avg) < -20 ? "text-red-600 font-semibold" :
                                parseInt(params.rpm_vs_avg) < 0 ? "text-amber-600" :
                                    "text-gray-500"
                        )}>
                            ({params.rpm_vs_avg})
                        </span>
                    )}
                </div>
            )}
            {params.feed && (
                <div className="flex items-center gap-1">
                    <span className="text-gray-600">Feed:</span>
                    <span className={`font-semibold ${isSuccess ? 'text-green-700' : ''}`}>{params.feed}</span>
                    {params.feed_vs_avg && !isSuccess && (
                        <span className={cn(
                            "text-xs",
                            parseInt(params.feed_vs_avg) < -20 ? "text-red-600 font-semibold" :
                                parseInt(params.feed_vs_avg) < 0 ? "text-amber-600" :
                                    "text-gray-500"
                        )}>
                            ({params.feed_vs_avg})
                        </span>
                    )}
                </div>
            )}
            {params.depth && (
                <div className="flex items-center gap-1">
                    <span className="text-gray-600">Depth:</span>
                    <span className={`font-semibold ${isSuccess ? 'text-green-700' : ''}`}>{params.depth}mm</span>
                </div>
            )}
        </div>
    );
}

function CausesList({ causes }: { causes: string[] }) {
    return (
        <ul className="text-xs space-y-1">
            {causes.map((cause, idx) => (
                <li key={idx} className="flex items-start gap-1">
                    <span className="text-red-600">•</span>
                    <span>{cause}</span>
                </li>
            ))}
        </ul>
    );
}
