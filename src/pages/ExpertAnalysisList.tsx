import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Calendar, TrendingUp, FileText, Sparkles, ChevronRight, Activity } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

interface AnalysisRecord {
    id: string;
    sheet_id: string;
    document_number: string;
    machine_code: string;
    date: string;
    overall_score: number;
    overall_level: string;
    total_programs: number;
    total_issues: number;
    analyzed_at: string;
}

export default function ExpertAnalysisList() {
    const navigate = useNavigate();
    const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'excellent' | 'good' | 'fair' | 'poor'>('all');

    useEffect(() => {
        loadAnalyses();
    }, []);

    const loadAnalyses = async () => {
        try {
            // Load NC Headers that have been analyzed
            const { data: headers, error } = await supabase
                .from('nc_headers')
                .select('*')
                .order('date', { ascending: false })
                .order('created_at', { ascending: false });

            if (error) throw error;

            // Transform to analysis records (you can store actual analysis in a separate table if needed)
            const records: AnalysisRecord[] = (headers || []).map(h => ({
                id: h.id,
                sheet_id: h.id,
                document_number: h.document_number,
                machine_code: h.machine_code,
                date: h.date,
                overall_score: h.performance_score || 0,
                overall_level: getPerformanceLevel(h.performance_score || 0),
                total_programs: 0, // Will be loaded from details if needed
                total_issues: 0,
                analyzed_at: h.updated_at || h.created_at
            }));

            setAnalyses(records);
        } catch (err) {
            console.error('Error loading analyses:', err);
        } finally {
            setLoading(false);
        }
    };

    const getPerformanceLevel = (score: number) => {
        if (score >= 90) return 'Sangat Baik';
        if (score >= 75) return 'Baik';
        if (score >= 60) return 'Cukup';
        if (score >= 40) return 'Kurang';
        return 'Perlu Perbaikan';
    };


    const filteredAnalyses = analyses.filter(a => {
        if (filter === 'all') return true;
        if (filter === 'excellent') return a.overall_score >= 90;
        if (filter === 'good') return a.overall_score >= 75 && a.overall_score < 90;
        if (filter === 'fair') return a.overall_score >= 60 && a.overall_score < 75;
        if (filter === 'poor') return a.overall_score < 60;
        return true;
    });

    const stats = {
        total: analyses.length,
        excellent: analyses.filter(a => a.overall_score >= 90).length,
        good: analyses.filter(a => a.overall_score >= 75 && a.overall_score < 90).length,
        fair: analyses.filter(a => a.overall_score >= 60 && a.overall_score < 75).length,
        poor: analyses.filter(a => a.overall_score < 60).length,
        avgScore: analyses.length > 0
            ? Math.round(analyses.reduce((sum, a) => sum + a.overall_score, 0) / analyses.length)
            : 0
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <div className="absolute inset-0 bg-purple-500 rounded-2xl blur-xl opacity-20"></div>
                        <div className="relative bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl p-4">
                            <Brain size={32} className="text-white" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                            Expert Analysis History
                        </h1>
                        <p className="text-gray-600 mt-1">AI-Powered Performance Analysis Reports</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="bg-white px-4 py-2 rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Activity size={18} className="text-gray-400" />
                            <span className="text-sm text-gray-600">Avg Score:</span>
                            <span className="text-lg font-bold text-gray-900">{stats.avgScore}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-5 gap-4">
                <StatsCard
                    label="Total Analyses"
                    value={stats.total}
                    icon={<FileText size={20} />}
                    color="gray"
                    active={filter === 'all'}
                    onClick={() => setFilter('all')}
                />
                <StatsCard
                    label="Sangat Baik"
                    value={stats.excellent}
                    icon={<Sparkles size={20} />}
                    color="emerald"
                    active={filter === 'excellent'}
                    onClick={() => setFilter('excellent')}
                />
                <StatsCard
                    label="Baik"
                    value={stats.good}
                    icon={<TrendingUp size={20} />}
                    color="blue"
                    active={filter === 'good'}
                    onClick={() => setFilter('good')}
                />
                <StatsCard
                    label="Cukup"
                    value={stats.fair}
                    icon={<Calendar size={20} />}
                    color="amber"
                    active={filter === 'fair'}
                    onClick={() => setFilter('fair')}
                />
                <StatsCard
                    label="Perlu Perbaikan"
                    value={stats.poor}
                    icon={<Brain size={20} />}
                    color="red"
                    active={filter === 'poor'}
                    onClick={() => setFilter('poor')}
                />
            </div>

            {/* Analysis List */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                    <h2 className="font-semibold text-gray-900">
                        {filter === 'all' ? 'All Analyses' :
                            filter === 'excellent' ? 'Excellent Performance (90+)' :
                                filter === 'good' ? 'Good Performance (75-89)' :
                                    filter === 'fair' ? 'Fair Performance (60-74)' :
                                        'Need Improvement (<60)'}
                        <span className="text-gray-500 font-normal ml-2">({filteredAnalyses.length})</span>
                    </h2>
                </div>

                {loading ? (
                    <div className="p-12 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                        <p className="text-gray-500 mt-3">Loading analyses...</p>
                    </div>
                ) : filteredAnalyses.length === 0 ? (
                    <div className="p-12 text-center">
                        <Brain size={48} className="mx-auto text-gray-300 mb-3" />
                        <p className="text-gray-500 font-medium">No analyses found</p>
                        <p className="text-sm text-gray-400 mt-1">Start by analyzing sheets in Data Entry</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filteredAnalyses.map((analysis) => (
                            <AnalysisCard
                                key={analysis.id}
                                analysis={analysis}
                                onView={() => navigate(`/expert-analysis/${analysis.sheet_id}`)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ==================== COMPONENTS ====================

function StatsCard({ label, value, icon, color, active, onClick }: {
    label: string;
    value: number;
    icon: React.ReactNode;
    color: string;
    active: boolean;
    onClick: () => void;
}) {
    const colors = {
        gray: { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700', icon: 'text-gray-400' },
        emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', icon: 'text-emerald-500' },
        blue: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: 'text-blue-500' },
        amber: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', icon: 'text-amber-500' },
        red: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: 'text-red-500' }
    };

    const c = colors[color as keyof typeof colors] || colors.gray;

    return (
        <button
            onClick={onClick}
            className={cn(
                "p-4 rounded-xl border-2 transition-all hover:shadow-md text-left",
                active ? `${c.bg} ${c.border} shadow-sm` : "bg-white border-gray-200 hover:border-gray-300"
            )}
        >
            <div className="flex items-center justify-between mb-2">
                <div className={cn("p-2 rounded-lg", c.bg)}>
                    <div className={c.icon}>{icon}</div>
                </div>
                <span className={cn("text-2xl font-bold", active ? c.text : "text-gray-900")}>{value}</span>
            </div>
            <p className={cn("text-sm font-medium", active ? c.text : "text-gray-600")}>{label}</p>
        </button>
    );
}

function AnalysisCard({ analysis, onView }: { analysis: AnalysisRecord; onView: () => void }) {
    const colors = getScoreColor(analysis.overall_score);

    function getScoreColor(score: number) {
        if (score >= 90) return { bg: 'bg-emerald-500', light: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' };
        if (score >= 75) return { bg: 'bg-blue-500', light: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' };
        if (score >= 60) return { bg: 'bg-amber-500', light: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' };
        if (score >= 40) return { bg: 'bg-orange-500', light: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' };
        return { bg: 'bg-red-500', light: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' };
    }

    return (
        <div
            onClick={onView}
            className="p-5 hover:bg-gray-50 transition-colors cursor-pointer group"
        >
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 flex-1">
                    {/* Score Badge */}
                    <div className={cn("flex flex-col items-center p-3 rounded-xl border-2", colors.light, colors.border)}>
                        <span className={cn("text-2xl font-bold", colors.text)}>{Number(analysis.overall_score).toFixed(1)}</span>
                        <span className="text-xs text-gray-600">Score</span>
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-bold text-gray-900 text-lg">{analysis.document_number}</h3>
                            <span className={cn("px-3 py-1 rounded-lg text-xs font-semibold", colors.light, colors.text)}>
                                {analysis.overall_level}
                            </span>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span className="flex items-center gap-1.5">
                                <Calendar size={14} className="text-gray-400" />
                                {new Date(analysis.date).toLocaleDateString('id-ID')}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <Activity size={14} className="text-gray-400" />
                                {analysis.machine_code}
                            </span>
                            <span className="text-gray-400">•</span>
                            <span className="text-gray-500">
                                Analyzed {new Date(analysis.analyzed_at).toLocaleDateString('id-ID')}
                            </span>
                        </div>
                    </div>
                </div>

                {/* View Button */}
                <button className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-600 rounded-lg group-hover:bg-purple-100 transition-colors font-medium">
                    <Brain size={18} />
                    <span>View Analysis</span>
                    <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
            </div>
        </div>
    );
}
