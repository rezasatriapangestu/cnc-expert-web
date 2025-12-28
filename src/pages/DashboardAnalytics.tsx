import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Calendar, TrendingUp, AlertCircle, Activity, Filter, Clock, Zap, Target, Award, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { cn } from '../lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

interface DashboardStats {
    totalPrograms: number;
    totalPlanTime: string;
    totalActualTime: string;
    totalGapTime: string;
    totalGapPercentage: string;
    utilizationPercentage: number;
    status: 'Ok' | 'Over' | 'Under';
    feedLessThan100: number;
    smallestFeedRate: number;
    highestGapRate: number;
    highestGapProgram: string;
    avgPerformanceScore: number;
    onTimeDelivery: number;
}

interface ProblemCount {
    name: string;
    count: number;
}

interface GapRateData {
    programName: string;
    gapRate: number;
}

interface MachinePerformance {
    machine: string;
    totalTime: number;
    avgGap: number;
    problemCount: number;
}

interface ParetoData {
    programName: string;
    value: number;
    cumulativePercent: number;
}

export default function DashboardAnalytics() {
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
    const [selectedMachine, setSelectedMachine] = useState('');
    const [machines, setMachines] = useState<string[]>([]);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [categoryData, setCategoryData] = useState<ProblemCount[]>([]);
    const [descriptionData, setDescriptionData] = useState<ProblemCount[]>([]);
    const [gapRateData, setGapRateData] = useState<GapRateData[]>([]);
    const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
    const [machinePerformance, setMachinePerformance] = useState<MachinePerformance[]>([]);
    const [feedRateDistribution, setFeedRateDistribution] = useState<any[]>([]);
    const [paretoData, setParetoData] = useState<ParetoData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadMachines();
    }, []);

    useEffect(() => {
        loadDashboardData();
    }, [selectedMonth, selectedMachine]);

    const loadMachines = async () => {
        const { data } = await supabase.from('nc_headers').select('machine_code').not('machine_code', 'is', null).order('machine_code');
        if (data) setMachines([...new Set(data.map(d => d.machine_code))]);
    };

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const [year, month] = selectedMonth.split('-');
            const startDate = `${year}-${month}-01`;
            const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
            const endDate = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;

            let query = supabase.from('nc_headers').select('*, nc_details (*)').gte('date', startDate).lte('date', endDate).eq('status', 'Finished');
            if (selectedMachine) query = query.eq('machine_code', selectedMachine);

            const { data: headers } = await query;

            if (headers && headers.length > 0) {
                calculateStats(headers);
                calculateProblemCounts(headers);
                calculateGapRates(headers);
                calculateMachinePerformance(headers);
                calculateFeedRateDistribution(headers);
                calculateParetoData(headers);
            } else {
                setStats(null);
            }

            await loadMonthlyTrend();
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const secondsToTime = (seconds: number): string => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        return `${h}h ${m}m`;
    };

    const calculateStats = (headers: any[]) => {
        const allDetails = headers.flatMap(h => h.nc_details || []);
        const totalPlanSec = allDetails.reduce((sum, d) => sum + (d.plan_time || 0), 0);
        const totalActualSec = allDetails.reduce((sum, d) => sum + (d.actual_time || 0), 0);
        const totalGapSec = totalActualSec - totalPlanSec;
        const gapPct = totalPlanSec > 0 ? ((totalActualSec - totalPlanSec) / totalPlanSec) * 100 : 0;
        const util = totalPlanSec > 0 ? (totalActualSec / totalPlanSec) * 100 : 0;

        let status: 'Ok' | 'Over' | 'Under' = 'Ok';
        if (gapPct >= -10 && gapPct <= 10) status = 'Ok';
        else if (gapPct > 10) status = 'Over';
        else status = 'Under';

        const feedLess100 = allDetails.filter(d => d.feed_rate && d.feed_rate < 100).length;
        const feeds = allDetails.filter(d => d.feed_rate).map(d => d.feed_rate);
        const smallestFeed = feeds.length > 0 ? Math.min(...feeds) : 100;
        const gaps = allDetails.filter(d => d.gap_rate !== null).map(d => Math.abs(d.gap_rate));
        const highestGap = gaps.length > 0 ? Math.max(...gaps) : 0;
        const highestGapDetail = allDetails.find(d => d.gap_rate !== null && Math.abs(d.gap_rate) === highestGap);

        const avgPerformance = headers.reduce((sum, h) => sum + (h.performance_score || 0), 0) / headers.length;
        // Calculate On-Time Delivery based on INDIVIDUAL PROGRAMS (More accurate)
        const validPrograms = allDetails.filter(d => d.plan_time && d.plan_time > 0);
        const onTimePrograms = validPrograms.filter(d => {
            const gap = ((d.actual_time - d.plan_time) / d.plan_time) * 100;
            return Math.abs(gap) <= 10;
        }).length;
        const onTimeDelivery = validPrograms.length > 0 ? (onTimePrograms / validPrograms.length) * 100 : 0;

        setStats({
            totalPrograms: allDetails.length,
            totalPlanTime: secondsToTime(totalPlanSec),
            totalActualTime: secondsToTime(totalActualSec),
            totalGapTime: (totalGapSec < 0 ? '-' : '+') + secondsToTime(Math.abs(totalGapSec)),
            totalGapPercentage: `${gapPct >= 0 ? '+' : ''}${gapPct.toFixed(1)}%`,
            utilizationPercentage: util,
            status,
            feedLessThan100: feedLess100,
            smallestFeedRate: smallestFeed,
            highestGapRate: highestGap,
            highestGapProgram: highestGapDetail?.program_number || '-',
            avgPerformanceScore: Number(avgPerformance.toFixed(1)),
            onTimeDelivery: onTimeDelivery,
        });
    };

    const calculateProblemCounts = (headers: any[]) => {
        const allDetails = headers.flatMap(h => h.nc_details || []);
        const catCounts: Record<string, number> = {};
        allDetails.forEach(d => { if (d.problem_category) catCounts[d.problem_category] = (catCounts[d.problem_category] || 0) + 1; });
        setCategoryData(Object.entries(catCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));

        const descCounts: Record<string, number> = {};
        allDetails.forEach(d => { if (d.problem_description) descCounts[d.problem_description] = (descCounts[d.problem_description] || 0) + 1; });
        setDescriptionData(Object.entries(descCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));
    };

    const calculateGapRates = (headers: any[]) => {
        const allDetails = headers.flatMap(h => h.nc_details || []);
        const gapByProgram: Record<string, number> = {};
        allDetails.forEach(d => {
            if (d.gap_rate && Math.abs(d.gap_rate) > 10) {
                if (!gapByProgram[d.program_name] || Math.abs(d.gap_rate) > Math.abs(gapByProgram[d.program_name])) {
                    gapByProgram[d.program_name] = d.gap_rate;
                }
            }
        });
        setGapRateData(Object.entries(gapByProgram).map(([programName, gapRate]) => ({ programName, gapRate })).sort((a, b) => Math.abs(b.gapRate) - Math.abs(a.gapRate)).slice(0, 10));
    };

    const calculateMachinePerformance = (headers: any[]) => {
        const machineStats: Record<string, { totalTime: number; gaps: number[]; problems: number }> = {};
        headers.forEach(h => {
            const machine = h.machine_code;
            if (!machineStats[machine]) machineStats[machine] = { totalTime: 0, gaps: [], problems: 0 };
            const details = h.nc_details || [];
            machineStats[machine].totalTime += details.reduce((s: number, d: any) => s + (d.actual_time || 0), 0);
            details.forEach((d: any) => {
                if (d.gap_rate !== null) machineStats[machine].gaps.push(Math.abs(d.gap_rate));
                if (d.problem_category) machineStats[machine].problems++;
            });
        });

        const performance = Object.entries(machineStats).map(([machine, data]) => ({
            machine,
            totalTime: Math.round(data.totalTime / 3600),
            avgGap: data.gaps.length > 0 ? data.gaps.reduce((a, b) => a + b, 0) / data.gaps.length : 0,
            problemCount: data.problems,
        })).sort((a, b) => b.totalTime - a.totalTime).slice(0, 5);

        setMachinePerformance(performance);
    };

    const calculateFeedRateDistribution = (headers: any[]) => {
        const allDetails = headers.flatMap(h => h.nc_details || []);
        const ranges = [
            { label: '< 70%', min: 0, max: 70, count: 0 },
            { label: '70-85%', min: 70, max: 85, count: 0 },
            { label: '85-95%', min: 85, max: 95, count: 0 },
            { label: '95-100%', min: 95, max: 100, count: 0 },
            { label: '> 100%', min: 100, max: 999, count: 0 },
        ];

        allDetails.forEach(d => {
            if (d.feed_rate) {
                const range = ranges.find(r => d.feed_rate >= r.min && d.feed_rate < r.max);
                if (range) range.count++;
            }
        });

        setFeedRateDistribution(ranges);
    };

    const calculateParetoData = (headers: any[]) => {
        const allDetails = headers.flatMap(h => h.nc_details || []);

        // Group by program and calculate total actual time
        const programStats: Record<string, number> = {};
        allDetails.forEach(d => {
            const progName = d.program_name || 'Unknown';
            programStats[progName] = (programStats[progName] || 0) + (d.actual_time || 0);
        });

        // Convert to array and sort by value descending
        const sorted = Object.entries(programStats)
            .map(([programName, totalSeconds]) => ({
                programName,
                value: Math.round(totalSeconds / 3600 * 10) / 10, // Convert to hours with 1 decimal
            }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 20); // Top 20 programs

        // Calculate cumulative percentages
        const totalValue = sorted.reduce((sum, item) => sum + item.value, 0);
        let cumulative = 0;
        const paretoItems: ParetoData[] = sorted.map(item => {
            cumulative += item.value;
            return {
                programName: item.programName,
                value: item.value,
                cumulativePercent: (cumulative / totalValue) * 100,
            };
        });

        setParetoData(paretoItems);
    };

    const loadMonthlyTrend = async () => {
        const { data } = await supabase.from('nc_headers').select('date, performance_score, nc_details (plan_time, actual_time)').eq('status', 'Finished').order('date');
        if (data) {
            const grouped: Record<string, { plan: number; actual: number; performance: number; count: number }> = {};
            data.forEach(h => {
                const monthKey = h.date.slice(0, 7);
                if (!grouped[monthKey]) grouped[monthKey] = { plan: 0, actual: 0, performance: 0, count: 0 };
                (h.nc_details || []).forEach((d: any) => {
                    grouped[monthKey].plan += (d.plan_time || 0);
                    grouped[monthKey].actual += (d.actual_time || 0);
                });
                grouped[monthKey].performance += (h.performance_score || 0);
                grouped[monthKey].count++;
            });
            const trend = Object.entries(grouped).map(([month, data]) => ({
                month,
                plan: Math.round(data.plan / 3600),
                actual: Math.round(data.actual / 3600),
                performance: data.count > 0 ? Math.round(data.performance / data.count) : 0,
            })).slice(-6);
            setMonthlyTrend(trend);
        }
    };

    const monthlyChartData = {
        labels: monthlyTrend.map(d => d.month),
        datasets: [
            { label: 'Plan (h)', data: monthlyTrend.map(d => d.plan), backgroundColor: '#3b82f6', type: 'bar' as const },
            { label: 'Actual (h)', data: monthlyTrend.map(d => d.actual), backgroundColor: '#10b981', type: 'bar' as const },
            { label: 'Performance', data: monthlyTrend.map(d => d.performance), borderColor: '#f59e0b', backgroundColor: 'transparent', type: 'line' as const, yAxisID: 'y1' },
        ],
    };

    const categoryChartData = {
        labels: categoryData.map(d => d.name),
        datasets: [{ data: categoryData.map(d => d.count), backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'] }],
    };

    const descriptionChartData = {
        labels: descriptionData.slice(0, 5).map(d => d.name),
        datasets: [{ label: 'Count', data: descriptionData.slice(0, 5).map(d => d.count), backgroundColor: '#10b981' }],
    };

    const gapRateChartData = {
        labels: gapRateData.map(d => d.programName),
        datasets: [{ label: 'Gap Rate (%)', data: gapRateData.map(d => d.gapRate), backgroundColor: gapRateData.map(d => d.gapRate > 0 ? '#ef4444' : '#f59e0b') }],
    };

    const feedDistChartData = {
        labels: feedRateDistribution.map(d => d.label),
        datasets: [{ label: 'Programs', data: feedRateDistribution.map(d => d.count), backgroundColor: ['#ef4444', '#f59e0b', '#eab308', '#10b981', '#3b82f6'] }],
    };

    const paretoChartData = {
        labels: paretoData.map(d => d.programName),
        datasets: [
            {
                type: 'bar' as const,
                label: 'Actual Time (hours)',
                data: paretoData.map(d => d.value),
                backgroundColor: '#3b82f6',
                yAxisID: 'y',
            },
            {
                type: 'line' as const,
                label: 'Cumulative %',
                data: paretoData.map(d => d.cumulativePercent),
                borderColor: '#f59e0b',
                backgroundColor: 'transparent',
                borderWidth: 3,
                yAxisID: 'y1',
                tension: 0.4,
            },
        ],
    };

    const getInsights = (s: DashboardStats) => {
        const insights = [];
        if (s.onTimeDelivery >= 90) insights.push({ type: 'good', text: 'Excellent On-Time Delivery (>90%). Production is reliable.' });
        else if (s.onTimeDelivery < 70) insights.push({ type: 'bad', text: 'On-Time Delivery is critical (<70%). Investigate scheduling patterns.' });

        if (s.status === 'Over') insights.push({ type: 'bad', text: 'Overall Duration Ratio is OVER (>100%). Machines are running slower than planned.' });
        else if (s.status === 'Under') insights.push({ type: 'bad', text: 'Overall Duration Ratio is UNDER (<100%). Check for skipped processes or loose plan times.' });

        if (s.avgPerformanceScore > 85) insights.push({ type: 'good', text: 'Machine Performance Score is healthy.' });

        if (s.highestGapRate > 50) insights.push({ type: 'bad', text: `Extreme Gap detected (${s.highestGapRate.toFixed(1)}%) in program ${s.highestGapProgram}. Immediate review needed.` });

        return insights;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard Analytics</h1>
                    <p className="text-sm text-gray-500 mt-1">Comprehensive performance insights</p>
                </div>
            </div>

            {stats && (
                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                    <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                        <Activity size={18} className="text-blue-600" />
                        Executive Summary
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {getInsights(stats).length > 0 ? getInsights(stats).map((insight, i) => (
                            <div key={i} className={cn("p-3 rounded-lg flex items-start gap-3 text-sm",
                                insight.type === 'good' ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
                            )}>
                                {insight.type === 'good' ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <XCircle size={16} className="mt-0.5 shrink-0" />}
                                {insight.text}
                            </div>
                        )) : <p className="text-gray-500 italic">No critical anomalies detected.</p>}
                    </div>
                </div>
            )}

            <div className="bg-white p-4 rounded-lg border border-gray-200">
                <div className="flex items-center gap-4">
                    <Filter size={18} className="text-gray-400" />
                    <div className="flex gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Month</label>
                            <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Machine</label>
                            <select value={selectedMachine} onChange={(e) => setSelectedMachine(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="">All Machines</option>
                                {machines.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-12"><div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div></div>
            ) : stats ? (
                <>
                    {/* Primary KPIs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-white to-blue-50 p-5 rounded-2xl border border-blue-100 shadow-sm relative overflow-hidden group cursor-help" title="Total jumlah program yang telah selesai (status: Finished) pada periode yang dipilih. Data diambil dari semua nc_details yang terkait dengan nc_headers.">
                            <div className="absolute right-0 top-0 w-24 h-24 bg-blue-100/50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-700"></div>
                            <div className="flex items-center justify-between relative z-10">
                                <div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">Total Programs</p>
                                        <HelpCircle size={12} className="text-blue-400" />
                                    </div>
                                    <p className="text-3xl font-black text-gray-900">{stats.totalPrograms}</p>
                                </div>
                                <div className="p-3 bg-blue-500 rounded-xl text-white shadow-lg shadow-blue-200">
                                    <Activity size={24} />
                                </div>
                            </div>
                        </div>
                        <div className="bg-gradient-to-br from-white to-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm relative overflow-hidden group cursor-help" title="Total waktu rencana (plan_time) dari semua program. Dihitung dengan menjumlahkan semua plan_time dalam detik lalu dikonversi ke format jam dan menit (HHh MMm).">
                            <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-100/50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-700"></div>
                            <div className="flex items-center justify-between relative z-10">
                                <div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Plan Time</p>
                                        <HelpCircle size={12} className="text-emerald-400" />
                                    </div>
                                    <p className="text-2xl font-black text-gray-900 font-mono">{stats.totalPlanTime}</p>
                                </div>
                                <div className="p-3 bg-emerald-500 rounded-xl text-white shadow-lg shadow-emerald-200">
                                    <Target size={24} />
                                </div>
                            </div>
                        </div>
                        <div className="bg-gradient-to-br from-white to-indigo-50 p-5 rounded-2xl border border-indigo-100 shadow-sm relative overflow-hidden group cursor-help" title="Total waktu aktual (actual_time) dari semua program yang telah dikerjakan. Dihitung dengan menjumlahkan semua actual_time dalam detik lalu dikonversi ke format jam dan menit (HHh MMm).">
                            <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-100/50 rounded-full -mr-8 -mt-8 transition-transform group-hover:scale-150 duration-700"></div>
                            <div className="flex items-center justify-between relative z-10">
                                <div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Actual Time</p>
                                        <HelpCircle size={12} className="text-indigo-400" />
                                    </div>
                                    <p className="text-2xl font-black text-gray-900 font-mono">{stats.totalActualTime}</p>
                                </div>
                                <div className="p-3 bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-200">
                                    <Clock size={24} />
                                </div>
                            </div>
                        </div>
                        <div className={cn("p-5 rounded-2xl border shadow-sm relative overflow-hidden group cursor-help",
                            stats.status === 'Ok' ? 'bg-gradient-to-br from-white to-green-50 border-green-200' :
                                stats.status === 'Over' ? 'bg-gradient-to-br from-white to-red-50 border-red-200' :
                                    'bg-gradient-to-br from-white to-orange-50 border-orange-200'
                        )} title="Duration Ratio = (Total Actual Time / Total Plan Time) × 100%. Indikator efisiensi waktu produksi. 100% = tepat sesuai rencana. Status: OK (90-110%), OVER (>110% = terlambat), UNDER (<90% = terlalu cepat, mungkin ada proses yang dilewati).">
                            <div className="flex items-center justify-between relative z-10">
                                <div>
                                    <div className="flex items-center gap-1 mb-1">
                                        <p className={cn("text-xs font-bold uppercase tracking-wider",
                                            stats.status === 'Ok' ? 'text-green-600' : stats.status === 'Over' ? 'text-red-600' : 'text-orange-600'
                                        )}>Duration Ratio</p>
                                        <HelpCircle size={12} className={cn(
                                            stats.status === 'Ok' ? 'text-green-400' : stats.status === 'Over' ? 'text-red-400' : 'text-orange-400'
                                        )} />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <p className="text-3xl font-black text-gray-900">{stats.utilizationPercentage.toFixed(1)}%</p>
                                        <span className={cn("px-2 py-0.5 rounded text-[10px] uppercase font-bold border",
                                            stats.status === 'Ok' ? 'bg-green-100 text-green-700 border-green-200' :
                                                stats.status === 'Over' ? 'bg-red-100 text-red-700 border-red-200' :
                                                    'bg-orange-100 text-orange-700 border-orange-200'
                                        )}>{stats.status}</span>
                                    </div>
                                </div>
                                <div className={cn("p-3 rounded-xl text-white shadow-lg",
                                    stats.status === 'Ok' ? 'bg-green-500 shadow-green-200' :
                                        stats.status === 'Over' ? 'bg-red-500 shadow-red-200' :
                                            'bg-orange-500 shadow-orange-200'
                                )}>
                                    <AlertCircle size={24} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Secondary KPIs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-4 rounded-lg border border-gray-200 cursor-help" title="Selisih waktu antara Actual Time dan Plan Time (Actual - Plan). Nilai positif (+) menunjukkan keterlambatan (overtime), nilai negatif (-) menunjukkan lebih cepat dari rencana.">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-100 rounded-lg"><TrendingUp size={20} className="text-blue-600" /></div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-1">
                                        <p className="text-xs text-gray-500">Gap Time</p>
                                        <HelpCircle size={10} className="text-gray-400" />
                                    </div>
                                    <p className="text-lg font-bold text-gray-900">{stats.totalGapTime}</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-help" title="Rata-rata Performance Score yang dihitung menggunakan Fuzzy Logic (Metode Mamdani). Score mempertimbangkan Efisiensi Waktu, Konsistensi, dan Kompleksitas. Nilai 0-100, semakin tinggi semakin baik.">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-purple-100 rounded-xl text-purple-600"><Award size={20} /></div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-1">
                                        <p className="text-xs text-gray-500 font-medium uppercase">Avg Performance</p>
                                        <HelpCircle size={10} className="text-gray-400" />
                                    </div>
                                    <p className="text-2xl font-black text-gray-900">{stats.avgPerformanceScore.toFixed(1)}</p>
                                </div>
                            </div>
                            <div className="mt-2 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-purple-500 rounded-full" style={{ width: `${stats.avgPerformanceScore}%` }}></div>
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm cursor-help" title="Persentase program yang selesai tepat waktu (gap ±10% dari plan time). Dihitung dari total program yang memiliki gap absolut ≤10%. Nilai tinggi (>90%) menunjukkan produksi yang reliabel.">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-green-100 rounded-xl text-green-600"><Target size={20} /></div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-1">
                                        <p className="text-xs text-gray-500 font-medium uppercase">On-Time Delivery</p>
                                        <HelpCircle size={10} className="text-gray-400" />
                                    </div>
                                    <p className="text-2xl font-black text-gray-900">{stats.onTimeDelivery.toFixed(1)}%</p>
                                </div>
                            </div>
                        </div>
                        <div className="bg-white p-4 rounded-lg border border-gray-200 cursor-help" title="Gap rate tertinggi yang ditemukan di antara semua program. Gap rate = ((actual_time - plan_time) / plan_time) × 100%. Nilai tinggi (>50%) menunjukkan program dengan deviasi ekstrem yang perlu review segera.">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-red-100 rounded-lg"><Zap size={20} className="text-red-600" /></div>
                                <div className="flex-1">
                                    <div className="flex items-center gap-1">
                                        <p className="text-xs text-gray-500">Max Gap Rate</p>
                                        <HelpCircle size={10} className="text-gray-400" />
                                    </div>
                                    <p className="text-lg font-bold text-gray-900">{stats.highestGapRate.toFixed(1)}%</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Charts Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Monthly Trend */}
                        {monthlyTrend.length > 0 && (
                            <div className="lg:col-span-2 bg-white p-6 rounded-lg border border-gray-200">
                                <h3 className="font-semibold text-gray-900 mb-4">Monthly Performance Trend</h3>
                                <div className="h-72"><Bar data={monthlyChartData as any} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true }, y1: { position: 'right', beginAtZero: true, grid: { drawOnChartArea: false } } } }} /></div>
                            </div>
                        )}

                        {/* Problem Categories */}
                        <div className="bg-white p-6 rounded-lg border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Problem Categories</h3>
                            {categoryData.length > 0 ? <div className="h-64"><Doughnut data={categoryChartData} options={{ responsive: true, maintainAspectRatio: false }} /></div> : <p className="text-gray-400 text-center py-12">No data</p>}
                        </div>

                        {/* Feed Rate Distribution */}
                        <div className="bg-white p-6 rounded-lg border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Feed Rate Distribution</h3>
                            {feedRateDistribution.length > 0 ? <div className="h-64"><Bar data={feedDistChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} /></div> : <p className="text-gray-400 text-center py-12">No data</p>}
                        </div>

                        {/* Top Problems */}
                        <div className="bg-white p-6 rounded-lg border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Top 5 Problems</h3>
                            {descriptionData.length > 0 ? <div className="h-64"><Bar data={descriptionChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} /></div> : <p className="text-gray-400 text-center py-12">No data</p>}
                        </div>

                        {/* Machine Performance */}
                        <div className="bg-white p-6 rounded-lg border border-gray-200">
                            <h3 className="font-semibold text-gray-900 mb-4">Top 5 Machines by Usage</h3>
                            {machinePerformance.length > 0 ? (
                                <div className="space-y-3">
                                    {machinePerformance.map((m, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900">{m.machine}</p>
                                                <p className="text-xs text-gray-500">{m.totalTime}h total • {m.problemCount} problems</p>
                                            </div>
                                            <div className={cn("px-3 py-1 rounded-full text-xs font-semibold", m.avgGap <= 10 ? 'bg-green-100 text-green-700' : m.avgGap <= 20 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700')}>
                                                {m.avgGap.toFixed(1)}% avg gap
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : <p className="text-gray-400 text-center py-12">No data</p>}
                        </div>

                        {/* Gap Rate by Program */}
                        {gapRateData.length > 0 && (
                            <div className="lg:col-span-2 bg-white p-6 rounded-lg border border-gray-200">
                                <h3 className="font-semibold text-gray-900 mb-4">Top 10 Gap Rate by Program</h3>
                                <div className="h-80"><Bar data={gapRateChartData} options={{ responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } } }} /></div>
                            </div>
                        )}

                        {/* Pareto Analysis */}
                        {paretoData.length > 0 && (
                            <div className="lg:col-span-2 bg-white p-6 rounded-lg border border-gray-200">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-semibold text-gray-900">Pareto Analysis - Program Distribution</h3>
                                    <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">80/20 Rule</span>
                                </div>
                                <p className="text-sm text-gray-600 mb-4">Identifies which programs contribute most to total production time (80% of time from 20% of programs)</p>
                                <div className="h-96">
                                    <Bar
                                        data={paretoChartData as any}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            interaction: {
                                                mode: 'index' as const,
                                                intersect: false,
                                            },
                                            plugins: {
                                                legend: {
                                                    display: true,
                                                    position: 'top' as const,
                                                },
                                                tooltip: {
                                                    callbacks: {
                                                        label: function (context: any) {
                                                            const label = context.dataset.label || '';
                                                            const value = context.parsed.y;
                                                            if (context.dataset.type === 'line') {
                                                                return `${label}: ${value.toFixed(1)}%`;
                                                            }
                                                            return `${label}: ${value.toFixed(1)}h`;
                                                        }
                                                    }
                                                },
                                            },
                                            scales: {
                                                y: {
                                                    type: 'linear' as const,
                                                    display: true,
                                                    position: 'left' as const,
                                                    beginAtZero: true,
                                                    title: {
                                                        display: true,
                                                        text: 'Actual Time (hours)',
                                                    },
                                                },
                                                y1: {
                                                    type: 'linear' as const,
                                                    display: true,
                                                    position: 'right' as const,
                                                    beginAtZero: true,
                                                    max: 100,
                                                    title: {
                                                        display: true,
                                                        text: 'Cumulative %',
                                                    },
                                                    grid: {
                                                        drawOnChartArea: false,
                                                    },
                                                },
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
                    <Calendar size={48} className="text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-600 font-medium">No data available</p>
                    <p className="text-gray-400 text-sm mt-1">Select a different period</p>
                </div>
            )}
        </div>
    );
}
