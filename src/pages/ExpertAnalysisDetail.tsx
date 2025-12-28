import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Download, Share2, Brain, Calendar, Activity, Award, CheckCircle, AlertTriangle, Wrench } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { performPatternBasedAnalysis } from '../lib/simplified-expert-analysis';
import type { PatternBasedAnalysis } from '../lib/pattern-based-expert';
import type { RowData } from './NCSheetForm';
import { ExpertAnalysisContent } from '../components/ExpertAnalysisContent';
import { cn } from '../lib/utils';

interface SheetHeader {
    id: string;
    document_number: string;
    date: string;
    machine_code: string;
    status: string;
    performance_score: number;
}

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
    remark: string;
    // Enhanced fields
    tool_category?: string;
    tool_method?: string;
    tool_stock?: number;
    tool_type?: string;
    tool_dia?: number;
    cutting_depth?: number;
    cutting_step?: number;
    rpm?: number;
    feed_value?: number;
}

export default function ExpertAnalysisDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [header, setHeader] = useState<SheetHeader | null>(null);
    const [details, setDetails] = useState<SheetDetail[]>([]);
    const [analysis, setAnalysis] = useState<PatternBasedAnalysis | null>(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);

    useEffect(() => {
        if (id) {
            loadSheetData(id);
        }
    }, [id]);

    const loadSheetData = async (sheetId: string) => {
        try {
            setLoading(true);

            const { data: headerData, error: headerError } = await supabase
                .from('nc_headers')
                .select('*')
                .eq('id', sheetId)
                .single();

            if (headerError) throw headerError;
            setHeader(headerData);

            const { data: detailsData, error: detailsError } = await supabase
                .from('nc_details')
                .select('*')
                .eq('header_id', sheetId)
                .order('id', { ascending: true });

            if (detailsError) throw detailsError;
            setDetails(detailsData || []);

            if (detailsData && detailsData.length > 0) {
                await analyzeData(detailsData);
            }

        } catch (error) {
            console.error('Error loading sheet:', error);
        } finally {
            setLoading(false);
        }
    };

    const analyzeData = async (detailsData: SheetDetail[]) => {
        try {
            setAnalyzing(true);

            const rows: RowData[] = detailsData.map(d => ({
                id: d.id.toString(),
                programNo: d.program_number,
                programName: d.program_name,
                planTime: secondsToTime(d.plan_time),
                actualTime: secondsToTime(d.actual_time),
                feedRate: d.feed_rate !== null ? d.feed_rate : '',
                gapRate: d.gap_rate,
                gapTime: d.actual_time && d.plan_time ? secondsToTime(d.actual_time - d.plan_time) : null,
                problemCategory: d.problem_category || '',
                problemDesc: d.problem_description || '',
                remark: d.remark || '',
                toolCategory: d.tool_category,
                toolMethod: d.tool_method,
                toolStock: d.tool_stock,
                toolType: d.tool_type,
                toolDia: d.tool_dia,
                cuttingDepth: d.cutting_depth,
                cuttingStep: d.cutting_step,
                rpm: d.rpm,
                feedValue: d.feed_value
            }));

            const result = await performPatternBasedAnalysis(rows);
            setAnalysis(result);

        } catch (error) {
            console.error('Error analyzing data:', error);
        } finally {
            setAnalyzing(false);
        }
    };

    const secondsToTime = (seconds: number): string => {
        const absS = Math.abs(seconds);
        const h = Math.floor(absS / 3600).toString().padStart(2, '0');
        const m = Math.floor((absS % 3600) / 60).toString().padStart(2, '0');
        const s = (absS % 60).toString().padStart(2, '0');
        return (seconds < 0 ? '-' : '') + `${h}:${m}:${s}`;
    };

    const handleReanalyze = () => {
        if (details.length > 0) {
            analyzeData(details);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mb-4"></div>
                    <p className="text-gray-600">Loading analysis...</p>
                </div>
            </div>
        );
    }

    if (!header) {
        return (
            <div className="text-center py-12">
                <Brain size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600 mb-4">Sheet not found</p>
                <button
                    onClick={() => navigate('/expert-analysis')}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                    Back to List
                </button>
            </div>
        );
    }



    return (
        <div className="space-y-6">
            {/* CORPORATE HEADER - BLUE THEME */}
            <div className="bg-white border-2 border-blue-200 rounded-lg shadow-md overflow-hidden">
                <div className="bg-blue-600 px-6 py-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate('/expert-analysis')}
                                className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
                                title="Back to list"
                            >
                                <ArrowLeft size={20} className="text-blue-100" />
                            </button>

                            <div className="flex items-center gap-3">
                                <div className="bg-blue-500 rounded-lg p-3 border border-blue-400">
                                    <Brain size={28} className="text-white" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                                        {header.document_number}
                                        {analysis && analysis.overall_score >= 90 && <Award size={22} className="text-amber-300" />}
                                    </h1>
                                    <div className="flex items-center gap-3 text-blue-100 mt-1 text-xs">
                                        <span className="flex items-center gap-1">
                                            <Calendar size={13} />
                                            {new Date(header.date).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                                        </span>
                                        <span className="text-blue-400">•</span>
                                        <span className="flex items-center gap-1">
                                            <Activity size={13} />
                                            {header.machine_code}
                                        </span>
                                        <span className="text-blue-400">•</span>
                                        <span className="px-2 py-0.5 bg-blue-500 rounded text-xs font-medium border border-blue-400">
                                            {header.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Score + Actions */}
                        <div className="flex items-center gap-3">
                            <div className="flex flex-col gap-2">
                                <button
                                    onClick={handleReanalyze}
                                    disabled={analyzing}
                                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white rounded-lg transition-colors disabled:opacity-50 font-medium text-sm"
                                >
                                    <RefreshCw size={14} className={analyzing ? 'animate-spin' : ''} />
                                    {analyzing ? 'Analyzing...' : 'Reanalyze'}
                                </button>

                                <div className="flex gap-2">
                                    <button className="flex items-center gap-1.5 px-3 py-2 bg-blue-500 hover:bg-blue-700 border border-blue-400 text-white rounded-lg transition-colors text-xs font-medium">
                                        <Share2 size={13} />
                                        Share
                                    </button>
                                    <button className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-blue-50 text-blue-600 rounded-lg transition-colors font-semibold text-xs border border-blue-300">
                                        <Download size={13} />
                                        PDF
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Stats */}
                {analysis && (
                    <div className="px-6 py-5 bg-blue-50 border-t border-blue-200">
                        <div className="grid grid-cols-4 gap-3">
                            <div className="bg-white border border-blue-200 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Activity size={18} className="text-blue-700" />
                                </div>
                                <div>
                                    <p className="text-xs text-blue-700 font-medium uppercase tracking-wide">Programs</p>
                                    <p className="text-xl font-bold text-blue-900">{analysis.time_deviation_analysis.summary.total_programs}</p>
                                </div>
                            </div>
                            <div className="bg-white border border-amber-200 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                                <div className="p-2 bg-amber-100 rounded-lg">
                                    <AlertTriangle size={18} className="text-amber-700" />
                                </div>
                                <div>
                                    <p className="text-xs text-amber-700 font-medium uppercase tracking-wide">Issues Found</p>
                                    <p className="text-xl font-bold text-amber-900">{analysis.outliers.length}</p>
                                </div>
                            </div>
                            <div className="bg-white border border-red-200 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                                <div className="p-2 bg-red-100 rounded-lg">
                                    <Wrench size={18} className="text-red-700" />
                                </div>
                                <div>
                                    <p className="text-xs text-red-700 font-medium uppercase tracking-wide">Problems</p>
                                    <p className="text-xl font-bold text-red-900">{analysis.problem_analysis.total_problems}</p>
                                </div>
                            </div>
                            <div className="bg-white border border-emerald-200 rounded-lg px-4 py-3 flex items-center gap-3 shadow-sm">
                                <div className="p-2 bg-emerald-100 rounded-lg">
                                    <CheckCircle size={18} className="text-emerald-700" />
                                </div>
                                <div>
                                    <p className="text-xs text-emerald-700 font-medium uppercase tracking-wide">Patterns</p>
                                    <p className="text-xl font-bold text-emerald-900">{analysis.patterns.length}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* CONTENT - Normal page flow, no modal */}
            {analysis ? (
                <ExpertAnalysisContent analysis={analysis} rawData={details} header={header} />
            ) : (
                <>
                    {/* PERFORMANCE SUMMARY - Only show if AI analysis not available */}
                    {details.length > 0 && (
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            {/* Header */}
                            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-3 border-b border-gray-200">
                                <h3 className="font-bold text-gray-800">Operational Summary (Basic)</h3>
                            </div>

                            <div className="p-6">
                                {/* Main Metrics Grid - Row 1 */}
                                <div className="grid grid-cols-4 gap-4 mb-4">
                                    <div className="text-center">
                                        <div className="text-xs text-gray-500 mb-1">Programs</div>
                                        <div className="text-2xl font-bold text-gray-900">{details.length}</div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Plan Time</div>
                                        <div className="text-lg font-bold text-blue-600 font-mono">
                                            {secondsToTime(details.reduce((sum, d) => sum + d.plan_time, 0))}
                                        </div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Actual Time</div>
                                        <div className="text-lg font-bold text-indigo-600 font-mono">
                                            {secondsToTime(details.reduce((sum, d) => sum + d.actual_time, 0))}
                                        </div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Gap</div>
                                        <div className={cn("text-lg font-bold font-mono",
                                            details.reduce((sum, d) => sum + (d.actual_time - d.plan_time), 0) > 0 ? "text-red-600" :
                                                details.reduce((sum, d) => sum + (d.actual_time - d.plan_time), 0) < 0 ? "text-orange-600" : "text-green-600"
                                        )}>
                                            {details.reduce((sum, d) => sum + (d.actual_time - d.plan_time), 0) < 0 ? '' : '+'}
                                            {secondsToTime(Math.abs(details.reduce((sum, d) => sum + (d.actual_time - d.plan_time), 0)))}
                                        </div>
                                    </div>
                                </div>

                                {/* Row 2: Secondary Metrics */}
                                <div className="grid grid-cols-4 gap-4 pb-4 border-b border-gray-200">
                                    <div className="text-center">
                                        <div className="text-xs text-gray-500 mb-1">Gap %</div>
                                        <div className="text-xl font-bold text-gray-900">
                                            {(details.reduce((sum, d) => sum + (d.gap_rate || 0), 0) / details.length).toFixed(1)}%
                                        </div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Status</div>
                                        <div className="inline-block px-3 py-1 rounded-full text-sm font-bold bg-gray-100 text-gray-600">
                                            Pending AI
                                        </div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Feed &lt; 100%</div>
                                        <div className="text-xl font-bold text-gray-900">
                                            {details.filter(d => d.feed_rate !== null && d.feed_rate < 100).length}
                                        </div>
                                    </div>

                                    <div className="text-center border-l border-gray-200">
                                        <div className="text-xs text-gray-500 mb-1">Max Dev</div>
                                        <div className="text-xl font-bold text-red-600">
                                            {Math.max(...details.map(d => Math.abs(d.gap_rate || 0))).toFixed(1)}%
                                        </div>
                                    </div>
                                </div>

                                {/* Performance Score Section - Use stored score from database */}
                                {header && (
                                    <div className="mt-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="text-center">
                                                    <div className="text-xs text-gray-500 mb-1">Basic Efficiency</div>
                                                    <div className={cn("text-4xl font-extrabold",
                                                        header.performance_score >= 90 ? "text-green-600" :
                                                            header.performance_score >= 75 ? "text-blue-600" :
                                                                header.performance_score >= 50 ? "text-yellow-600" : "text-red-600"
                                                    )}>
                                                        {header.performance_score.toFixed(1)}
                                                    </div>
                                                </div>
                                                <div className="h-12 w-px bg-gray-300"></div>
                                                <div>
                                                    <div className={cn("text-2xl font-bold mb-1",
                                                        header.performance_score >= 90 ? "text-green-600" :
                                                            header.performance_score >= 75 ? "text-blue-600" :
                                                                header.performance_score >= 50 ? "text-yellow-600" : "text-red-600"
                                                    )}>
                                                        {header.performance_score >= 90 ? "Excellent" :
                                                            header.performance_score >= 75 ? "Good" :
                                                                header.performance_score >= 50 ? "Fair" : "Poor"}
                                                    </div>
                                                    <div className="text-xs text-gray-500">Operation Basis</div>
                                                </div>
                                            </div>
                                            <div className="flex-1 max-w-xs ml-6">
                                                <div className="h-6 bg-gray-200 rounded-full overflow-hidden">
                                                    <div
                                                        className={cn("h-full transition-all duration-500",
                                                            header.performance_score >= 90 ? 'bg-green-500' :
                                                                header.performance_score >= 75 ? 'bg-blue-500' :
                                                                    header.performance_score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                                        )}
                                                        style={{ width: `${header.performance_score}%` }}
                                                    />
                                                </div>
                                                <div className="flex justify-between text-xs text-gray-400 mt-1">
                                                    <span>0</span>
                                                    <span>50</span>
                                                    <span>100</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-16 text-center">
                        <Brain size={64} className="mx-auto text-gray-300 mb-4" />
                        <p className="text-xl text-gray-600 font-medium mb-2">Analysis Ready</p>
                        <p className="text-gray-500 mb-6">Click the button below to generate expert AI analysis</p>
                        <button
                            onClick={handleReanalyze}
                            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all font-semibold shadow-lg"
                        >
                            Run Expert Analysis
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
