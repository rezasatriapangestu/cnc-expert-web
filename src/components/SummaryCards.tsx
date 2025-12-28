import { cn } from '../lib/utils';

interface SummaryCardsProps {
    rows: Array<{
        programNo: string;
        planTime: string;
        actualTime: string;
        feedRate: number | '';
        gapRate: number | null;
    }>;
    performance: {
        score: number;
        label: string;
        color: string;
    } | null;
    timeToSeconds: (time: string) => number;
    secondsToTime: (seconds: number) => string;
}

export function SummaryCards({ rows, performance, timeToSeconds, secondsToTime }: SummaryCardsProps) {
    // Calculate totals
    const totalPlan = rows.reduce((sum, r) => sum + timeToSeconds(r.planTime), 0);
    const totalActual = rows.reduce((sum, r) => sum + timeToSeconds(r.actualTime), 0);
    const totalGap = totalActual - totalPlan;
    // Status
    const gapPct = totalPlan > 0 ? ((totalActual - totalPlan) / totalPlan) * 100 : 0;

    // Status Logic - Consistent with Expert Analysis
    const getStatus = () => {
        if (gapPct > 10) return { label: 'Over', color: 'text-red-700', bg: 'bg-red-100' };
        if (gapPct < -10) return { label: 'Under', color: 'text-orange-700', bg: 'bg-orange-100' };
        return { label: 'Ok', color: 'text-green-700', bg: 'bg-green-100' };
    };
    const status = getStatus();

    // Feed stats
    const feedLess100 = rows.filter(r => r.feedRate !== '' && Number(r.feedRate) < 100).length;

    // Gap stats
    const gaps = rows.filter(r => r.gapRate !== null).map(r => Math.abs(r.gapRate!));
    const maxGap = gaps.length > 0 ? Math.max(...gaps) : 0;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-3 border-b border-gray-200">
                <h3 className="font-bold text-gray-800">Sheet Summary</h3>
            </div>

            <div className="p-6">
                {/* Main Metrics Grid - 2 rows x 4 cols */}
                <div className="grid grid-cols-4 gap-4 mb-4">
                    {/* Row 1: Primary Metrics */}
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Programs</div>
                        <div className="text-2xl font-bold text-gray-900">{rows.filter(r => r.programNo).length}</div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Plan Time</div>
                        <div className="text-lg font-bold text-blue-600 font-mono">{secondsToTime(totalPlan)}</div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Actual Time</div>
                        <div className="text-lg font-bold text-indigo-600 font-mono">{secondsToTime(totalActual)}</div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Gap</div>
                        <div className={cn("text-lg font-bold font-mono", status.color)}>
                            {(totalGap < 0 ? '' : '+') + secondsToTime(Math.abs(totalGap))}
                        </div>
                    </div>
                </div>

                {/* Row 2: Secondary Metrics */}
                <div className="grid grid-cols-4 gap-4 pb-4 border-b border-gray-200">
                    <div className="text-center">
                        <div className="text-xs text-gray-500 mb-1">Gap %</div>
                        <div className={cn("text-xl font-bold", status.color)}>
                            {(gapPct >= 0 ? '+' : '') + gapPct.toFixed(1)}%
                        </div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Status</div>
                        <div className={cn("inline-block px-3 py-1 rounded-full text-sm font-bold", status.color, status.bg)}>
                            {status.label}
                        </div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Feed &lt; 100%</div>
                        <div className="text-xl font-bold text-gray-900">{feedLess100}</div>
                    </div>

                    <div className="text-center border-l border-gray-200">
                        <div className="text-xs text-gray-500 mb-1">Max Dev</div>
                        <div className="text-xl font-bold text-red-600">
                            {gaps.length > 0 ? maxGap.toFixed(1) + '%' : '-'}
                        </div>
                    </div>
                </div>

                {/* Performance Score Section */}
                {performance && (
                    <div className="mt-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="text-center">
                                    <div className="text-xs text-gray-500 mb-1">Performance Score</div>
                                    <div className={cn("text-4xl font-extrabold", performance.color)}>
                                        {performance.score.toFixed(1)}
                                    </div>
                                </div>
                                <div className="h-12 w-px bg-gray-300"></div>
                                <div>
                                    <div className={cn("text-2xl font-bold mb-1", performance.color)}>
                                        {performance.label}
                                    </div>
                                    <div className="text-xs text-gray-500">Fuzzy Logic Analysis</div>
                                </div>
                            </div>
                            <div className="flex-1 max-w-xs ml-6">
                                <div className="h-6 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className={cn("h-full transition-all duration-500",
                                            performance.score >= 90 ? 'bg-green-500' :
                                                performance.score >= 75 ? 'bg-blue-500' :
                                                    performance.score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                                        )}
                                        style={{ width: `${performance.score}%` }}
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
    );
}
