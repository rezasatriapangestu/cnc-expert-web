import { X, Brain } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { SummaryCards } from './SummaryCards';

interface SheetSummaryModalProps {
    isOpen: boolean;
    onClose: () => void;
    headerId: string;
}

interface DetailRow {
    program_number: string;
    program_name: string;
    plan_time: number;
    actual_time: number;
    feed_rate: number | null;
    gap_rate: number | null;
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

interface HeaderData {
    document_number: string;
    date: string;
    machine_code: string;
    status: string;
    performance_score: number;
}

export function SheetSummaryModal({ isOpen, onClose, headerId }: SheetSummaryModalProps) {
    const navigate = useNavigate();
    const [header, setHeader] = useState<HeaderData | null>(null);
    const [details, setDetails] = useState<DetailRow[]>([]);
    const [loading, setLoading] = useState(true);

    // Helper functions
    const secondsToTime = (seconds: number): string => {
        const absS = Math.abs(seconds);
        const h = Math.floor(absS / 3600).toString().padStart(2, '0');
        const m = Math.floor((absS % 3600) / 60).toString().padStart(2, '0');
        const s = (absS % 60).toString().padStart(2, '0');
        return (seconds < 0 ? '-' : '') + `${h}:${m}:${s}`;
    };

    const timeToSeconds = (time: string): number => {
        const parts = time.split(':').map(Number);
        if (parts.length !== 3) return 0;
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    };

    const getPerformanceLabel = (score: number) => {
        if (score >= 90) return { label: 'Excellent', color: 'text-green-600' };
        if (score >= 75) return { label: 'Good', color: 'text-blue-600' };
        if (score >= 50) return { label: 'Fair', color: 'text-yellow-600' };
        return { label: 'Poor', color: 'text-red-600' };
    };

    useEffect(() => {
        if (isOpen && headerId) {
            loadData();
        }
    }, [isOpen, headerId]);

    const loadData = async () => {
        setLoading(true);
        try {
            // Load header
            const { data: headerData, error: headerError } = await supabase
                .from('nc_headers')
                .select('*')
                .eq('id', headerId)
                .single();

            if (headerError) throw headerError;
            setHeader(headerData);

            // Load details with enhanced fields
            const { data: detailsData, error: detailsError } = await supabase
                .from('nc_details')
                .select('*')
                .eq('header_id', headerId);

            if (detailsError) throw detailsError;
            setDetails(detailsData || []);
        } catch (error) {
            console.error('Error loading sheet data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Navigate to Expert Analysis Detail page
    const handleExpertAnalysis = () => {
        navigate(`/expert-analysis/${headerId}`);
    };

    if (!isOpen) return null;

    // Transform details to match SummaryCards format
    const rows = details.map(d => ({
        programNo: d.program_number,
        planTime: secondsToTime(d.plan_time),
        actualTime: secondsToTime(d.actual_time),
        feedRate: d.feed_rate === null ? '' as const : d.feed_rate,
        gapRate: d.gap_rate
    }));

    const performance = header ? {
        score: header.performance_score,
        ...getPerformanceLabel(header.performance_score)
    } : null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
                    <div className="text-white">
                        <h2 className="text-xl font-bold">Sheet Summary</h2>
                        {header && (
                            <p className="text-blue-100 text-sm mt-1">
                                {header.document_number} • {header.date} • {header.machine_code}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleExpertAnalysis}
                            disabled={loading}
                            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                        >
                            <Brain size={18} />
                            Expert Analisis
                        </button>
                        <button
                            onClick={onClose}
                            className="text-white hover:bg-white/20 p-2 rounded-full transition-colors"
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="text-gray-400">Loading...</div>
                        </div>
                    ) : (
                        <>
                            <SummaryCards
                                rows={rows}
                                performance={performance}
                                timeToSeconds={timeToSeconds}
                                secondsToTime={secondsToTime}
                            />


                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
                    <div className="flex justify-end">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
