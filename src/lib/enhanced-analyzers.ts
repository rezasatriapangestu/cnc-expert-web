// ============================================
// ENHANCED ANALYZERS
// ============================================

import type { RowData } from '../pages/NCSheetForm';
import type {
    TimeDeviationAnalysis,
    ProblemPattern,
    ParameterCorrelation,
    RootCauseAnalysis
} from './pattern-based-expert';

/**
 * Time Deviation Analyzer
 * Analyzes Plan vs Actual time differences
 */
export class TimeDeviationAnalyzer {
    /**
     * Convert time string (HH:MM:SS) to seconds
     */
    private timeToSeconds(time: string): number {
        const parts = time.split(':').map(Number);
        if (parts.length !== 3) return 0;
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }


    /**
     * Analyze time deviations for all rows
     */
    analyzeTimeDeviations(rows: RowData[], avgRPM: number, avgFeed: number): TimeDeviationAnalysis[] {
        const analyses: TimeDeviationAnalysis[] = [];

        for (const row of rows) {
            if (!row.planTime || !row.actualTime || row.gapRate == null) continue;

            const planSec = this.timeToSeconds(row.planTime);
            const actualSec = this.timeToSeconds(row.actualTime);
            const deviationSec = actualSec - planSec;
            const deviationPercent = row.gapRate;

            // Determine severity
            const absDeviation = Math.abs(deviationPercent);
            let severity: TimeDeviationAnalysis['severity'];
            if (absDeviation <= 5) severity = 'EXCELLENT';
            else if (absDeviation <= 10) severity = 'GOOD';
            else if (absDeviation <= 20) severity = 'FAIR';
            else if (absDeviation <= 40) severity = 'POOR';
            else severity = 'CRITICAL';

            // Identify likely causes
            const likelyCauses: string[] = [];

            if (row.rpm && avgRPM > 0) {
                const rpmDiff = ((row.rpm - avgRPM) / avgRPM) * 100;
                if (rpmDiff < -20) likelyCauses.push(`RPM rendah (${row.rpm} vs avg ${Math.round(avgRPM)})`);
                if (rpmDiff > 20) likelyCauses.push(`RPM tinggi (${row.rpm} vs avg ${Math.round(avgRPM)})`);
            }

            if (row.feedValue && avgFeed > 0) {
                const feedDiff = ((row.feedValue - avgFeed) / avgFeed) * 100;
                if (feedDiff < -20) likelyCauses.push(`Feed rendah (${row.feedValue} vs avg ${Math.round(avgFeed)})`);
                if (feedDiff > 20) likelyCauses.push(`Feed tinggi (${row.feedValue} vs avg ${Math.round(avgFeed)})`);
            }

            if (row.problemCategory || row.problemDesc) {
                likelyCauses.push(`Problem: ${row.problemCategory || row.problemDesc}`);
            }

            if (likelyCauses.length === 0 && absDeviation > 20) {
                likelyCauses.push('Penyebab tidak teridentifikasi - perlu investigasi');
            }

            analyses.push({
                program_id: row.id,
                program_name: row.programName || row.programNo,
                plan_time: row.planTime,
                actual_time: row.actualTime,
                deviation_percent: deviationPercent,
                deviation_seconds: deviationSec,
                severity,
                likely_causes: likelyCauses,
                parameters: {
                    rpm: row.rpm,
                    feed: row.feedValue,
                    depth: row.cuttingDepth,
                    rpm_vs_avg: row.rpm && avgRPM > 0 ? `${((row.rpm - avgRPM) / avgRPM * 100).toFixed(0)}%` : undefined,
                    feed_vs_avg: row.feedValue && avgFeed > 0 ? `${((row.feedValue - avgFeed) / avgFeed * 100).toFixed(0)}%` : undefined
                },
                problem: row.problemCategory || row.problemDesc || undefined
            });
        }

        return analyses;
    }
}

/**
 * Problem Pattern Analyzer
 * Analyzes recurring problems and their impact
 */
export class ProblemPatternAnalyzer {
    /**
     * Convert time string to seconds
     */
    private timeToSeconds(time: string): number {
        const parts = time.split(':').map(Number);
        if (parts.length !== 3) return 0;
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }

    /**
     * Analyze problem patterns
     */
    analyzeProblemPatterns(rows: RowData[]): ProblemPattern[] {
        // Group by problem
        const problemGroups = new Map<string, RowData[]>();

        for (const row of rows) {
            const problem = row.problemCategory || row.problemDesc;
            if (!problem || problem.trim() === '') continue;

            if (!problemGroups.has(problem)) {
                problemGroups.set(problem, []);
            }
            problemGroups.get(problem)!.push(row);
        }

        const patterns: ProblemPattern[] = [];

        for (const [problem, problemRows] of problemGroups.entries()) {
            // Calculate time impact
            const timeImpacts = problemRows
                .filter(r => r.gapRate != null)
                .map(r => Math.abs(r.gapRate!));

            const avgTimeImpact = timeImpacts.length > 0
                ? timeImpacts.reduce((a, b) => a + b, 0) / timeImpacts.length
                : 0;

            // Calculate total time lost (only positive delays)
            const totalTimeLost = problemRows
                .filter(r => r.gapTime && r.gapRate != null && r.gapRate > 0)
                .reduce((sum, r) => sum + Math.abs(this.timeToSeconds(r.gapTime!)), 0);

            // Get affected operations
            const operations = new Set(problemRows.map(r => r.toolCategory || 'UNKNOWN').filter(c => c !== 'UNKNOWN'));

            // Calculate common parameters
            const rpms = problemRows.map(r => r.rpm).filter(v => v != null) as number[];
            const feeds = problemRows.map(r => r.feedValue).filter(v => v != null) as number[];
            const depths = problemRows.map(r => r.cuttingDepth).filter(v => v != null) as number[];

            const avgRPM = rpms.length > 0 ? Math.round(rpms.reduce((a, b) => a + b, 0) / rpms.length) : undefined;
            const avgFeed = feeds.length > 0 ? Math.round(feeds.reduce((a, b) => a + b, 0) / feeds.length) : undefined;
            const avgDepth = depths.length > 0 ? Math.round((depths.reduce((a, b) => a + b, 0) / depths.length) * 10) / 10 : undefined;

            // Generate recommendations
            const recommendations: string[] = [];

            if (problem.toLowerCase().includes('tool') || problem.toLowerCase().includes('pahat')) {
                recommendations.push('Periksa kondisi tool sebelum operasi');
                recommendations.push('Pertimbangkan mengurangi feed rate atau depth of cut');
                if (avgRPM && avgRPM > 2500) {
                    recommendations.push(`RPM tinggi (${avgRPM}) - pertimbangkan menurunkan`);
                }
            }

            if (problem.toLowerCase().includes('material') || problem.toLowerCase().includes('keras')) {
                recommendations.push('Gunakan tool dengan coating yang sesuai');
                recommendations.push('Kurangi feed rate dan depth of cut');
                recommendations.push('Tingkatkan coolant flow');
            }

            if (recommendations.length === 0) {
                recommendations.push('Dokumentasikan solusi saat masalah ini terjadi');
                recommendations.push('Monitor parameter machining saat problem muncul');
            }

            patterns.push({
                problem_category: problem.split(' - ')[0] || problem,
                problem_description: problem,
                occurrence_count: problemRows.length,
                avg_time_impact_percent: Math.round(avgTimeImpact * 10) / 10,
                total_time_lost_seconds: totalTimeLost,
                affected_operations: Array.from(operations),
                common_parameters: {
                    avg_rpm: avgRPM,
                    avg_feed: avgFeed,
                    avg_depth: avgDepth
                },
                recommendations
            });
        }

        // Sort by occurrence count
        return patterns.sort((a, b) => b.occurrence_count - a.occurrence_count);
    }
}

/**
 * Parameter Correlation Analyzer
 * Analyzes correlation between parameters and time accuracy
 */
export class ParameterCorrelationAnalyzer {
    /**
     * Analyze parameter correlations
     */
    analyzeCorrelations(rows: RowData[]): ParameterCorrelation[] {
        const correlations: ParameterCorrelation[] = [];

        // Analyze RPM correlation
        const rpmAnalysis = this.analyzeRPMCorrelation(rows);
        if (rpmAnalysis) correlations.push(rpmAnalysis);

        // Analyze Feed correlation
        const feedAnalysis = this.analyzeFeedCorrelation(rows);
        if (feedAnalysis) correlations.push(feedAnalysis);

        // Analyze Depth correlation
        const depthAnalysis = this.analyzeDepthCorrelation(rows);
        if (depthAnalysis) correlations.push(depthAnalysis);

        return correlations;
    }

    private analyzeRPMCorrelation(rows: RowData[]): ParameterCorrelation | null {
        const validRows = rows.filter(r => r.rpm != null && r.gapRate != null);
        if (validRows.length < 5) return null;

        // Calculate dynamic thresholds based on data distribution (tertiles)
        const sortedRPMs = validRows.map(r => r.rpm!).sort((a, b) => a - b);
        const t1 = sortedRPMs[Math.floor(sortedRPMs.length * 0.33)]; // 33rd percentile
        const t2 = sortedRPMs[Math.floor(sortedRPMs.length * 0.67)]; // 67th percentile

        const lowRPM = validRows.filter(r => r.rpm! < t1);
        const medRPM = validRows.filter(r => r.rpm! >= t1 && r.rpm! < t2);
        const highRPM = validRows.filter(r => r.rpm! >= t2);

        const avgGapLow = lowRPM.length > 0 ? lowRPM.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / lowRPM.length : 0;
        const avgGapMed = medRPM.length > 0 ? medRPM.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / medRPM.length : 0;
        const avgGapHigh = highRPM.length > 0 ? highRPM.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / highRPM.length : 0;

        let correlationType: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' = 'NEUTRAL';
        let impactDescription = '';
        let optimalRange = '';
        let recommendation = '';

        if (avgGapHigh < avgGapLow && avgGapHigh < avgGapMed) {
            correlationType = 'POSITIVE';
            impactDescription = `RPM tinggi (≥${Math.round(t2)}) menghasilkan akurasi waktu lebih baik (${avgGapHigh.toFixed(1)}% vs ${avgGapLow.toFixed(1)}%)`;
            optimalRange = `${Math.round(t2)}-${Math.max(...sortedRPMs)} RPM`;
            recommendation = `Tingkatkan RPM ke range ${Math.round(t2)}-${Math.max(...sortedRPMs)} untuk akurasi lebih baik`;
        } else if (avgGapMed < avgGapLow && avgGapMed < avgGapHigh) {
            correlationType = 'NEUTRAL';
            impactDescription = `RPM sedang (${Math.round(t1)}-${Math.round(t2)}) memberikan hasil optimal (${avgGapMed.toFixed(1)}% deviation)`;
            optimalRange = `${Math.round(t1)}-${Math.round(t2)} RPM`;
            recommendation = `Pertahankan RPM di range ${Math.round(t1)}-${Math.round(t2)}`;
        } else {
            correlationType = 'NEGATIVE';
            impactDescription = `RPM rendah (<${Math.round(t1)}) menunjukkan akurasi lebih buruk (${avgGapLow.toFixed(1)}% deviation)`;
            optimalRange = `${Math.round(t1)}-${Math.round(t2)} RPM`;
            recommendation = `Hindari RPM di bawah ${Math.round(t1)}`;
        }

        const allRPMs = validRows.map(r => r.rpm!);
        const avgRPM = Math.round(allRPMs.reduce((a, b) => a + b, 0) / allRPMs.length);
        const minRPM = Math.min(...allRPMs);
        const maxRPM = Math.max(...allRPMs);

        // Calculate confidence based on multiple factors:
        // 1. Sample size (40 points max) - more samples = higher confidence
        const sampleScore = Math.min(40, (validRows.length / 50) * 40);

        // 2. Distribution balance (30 points max) - even distribution = better confidence
        const groupCounts = [lowRPM.length, medRPM.length, highRPM.length].filter(c => c > 0);
        const avgGroupSize = validRows.length / groupCounts.length;
        const distributionVariance = groupCounts.reduce((sum, count) =>
            sum + Math.pow(count - avgGroupSize, 2), 0) / groupCounts.length;
        const distributionBalance = 1 - Math.min(1, distributionVariance / (avgGroupSize * avgGroupSize));
        const distributionScore = distributionBalance * 30;

        // 3. Effect size (30 points max) - larger gap difference = stronger signal
        const gapValues = [avgGapLow, avgGapMed, avgGapHigh].filter(g => g > 0);
        const effectSize = gapValues.length > 1
            ? (Math.max(...gapValues) - Math.min(...gapValues)) / Math.max(...gapValues)
            : 0;
        const effectScore = Math.min(30, effectSize * 60);

        const confidenceScore = Math.round(sampleScore + distributionScore + effectScore);

        return {
            parameter: 'RPM',
            correlation_type: correlationType,
            impact_description: impactDescription,
            optimal_range: optimalRange,
            current_usage: `${minRPM}-${maxRPM} (avg: ${avgRPM})`,
            recommendation,
            confidence: Math.min(100, confidenceScore)
        };
    }

    private analyzeFeedCorrelation(rows: RowData[]): ParameterCorrelation | null {
        const validRows = rows.filter(r => r.feedValue != null && r.gapRate != null);
        if (validRows.length < 5) return null;

        // Calculate dynamic thresholds based on data distribution (tertiles)
        const sortedFeeds = validRows.map(r => r.feedValue!).sort((a, b) => a - b);
        const t1 = sortedFeeds[Math.floor(sortedFeeds.length * 0.33)]; // 33rd percentile
        const t2 = sortedFeeds[Math.floor(sortedFeeds.length * 0.67)]; // 67th percentile

        const lowFeed = validRows.filter(r => r.feedValue! < t1);
        const medFeed = validRows.filter(r => r.feedValue! >= t1 && r.feedValue! < t2);
        const highFeed = validRows.filter(r => r.feedValue! >= t2);

        const avgGapLow = lowFeed.length > 0 ? lowFeed.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / lowFeed.length : 0;
        const avgGapMed = medFeed.length > 0 ? medFeed.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / medFeed.length : 0;
        const avgGapHigh = highFeed.length > 0 ? highFeed.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / highFeed.length : 0;

        let correlationType: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' = 'NEUTRAL';
        let impactDescription = '';
        let optimalRange = '';
        let recommendation = '';

        if (avgGapMed < avgGapLow && avgGapMed < avgGapHigh) {
            correlationType = 'POSITIVE';
            impactDescription = `Feed rate optimal (${Math.round(t1)}-${Math.round(t2)}) memberikan akurasi terbaik (${avgGapMed.toFixed(1)}% deviation)`;
            optimalRange = `${Math.round(t1)}-${Math.round(t2)} mm/min`;
            recommendation = `Pertahankan feed rate di range ${Math.round(t1)}-${Math.round(t2)} mm/min`;
        } else if (avgGapLow > avgGapMed) {
            correlationType = 'NEGATIVE';
            impactDescription = `Feed rate rendah (<${Math.round(t1)}) menunjukkan akurasi lebih buruk (${avgGapLow.toFixed(1)}% deviation)`;
            optimalRange = `${Math.round(t1)}-${Math.round(t2)} mm/min`;
            recommendation = `Tingkatkan feed rate minimal ke ${Math.round(t1)} mm/min`;
        }

        const allFeeds = validRows.map(r => r.feedValue!);
        const avgFeed = Math.round(allFeeds.reduce((a, b) => a + b, 0) / allFeeds.length);
        const minFeed = Math.min(...allFeeds);
        const maxFeed = Math.max(...allFeeds);

        // Calculate confidence based on multiple factors (same as RPM)
        const sampleScore = Math.min(40, (validRows.length / 50) * 40);

        const groupCounts = [lowFeed.length, medFeed.length, highFeed.length].filter(c => c > 0);
        const avgGroupSize = validRows.length / groupCounts.length;
        const distributionVariance = groupCounts.reduce((sum, count) =>
            sum + Math.pow(count - avgGroupSize, 2), 0) / groupCounts.length;
        const distributionBalance = 1 - Math.min(1, distributionVariance / (avgGroupSize * avgGroupSize));
        const distributionScore = distributionBalance * 30;

        const gapValues = [avgGapLow, avgGapMed, avgGapHigh].filter(g => g > 0);
        const effectSize = gapValues.length > 1
            ? (Math.max(...gapValues) - Math.min(...gapValues)) / Math.max(...gapValues)
            : 0;
        const effectScore = Math.min(30, effectSize * 60);

        const confidenceScore = Math.round(sampleScore + distributionScore + effectScore);

        return {
            parameter: 'Feed Rate',
            correlation_type: correlationType,
            impact_description: impactDescription,
            optimal_range: optimalRange,
            current_usage: `${minFeed}-${maxFeed} (avg: ${avgFeed}) mm/min`,
            recommendation,
            confidence: Math.min(100, confidenceScore)
        };
    }

    private analyzeDepthCorrelation(rows: RowData[]): ParameterCorrelation | null {
        const validRows = rows.filter(r => r.cuttingDepth != null && r.gapRate != null && r.cuttingDepth !== 0);
        if (validRows.length < 5) return null;

        // Use absolute values for depth analysis
        const depths = validRows.map(r => Math.abs(r.cuttingDepth!));
        const avgDepth = depths.reduce((a, b) => a + b, 0) / depths.length;

        const shallowCuts = validRows.filter(r => Math.abs(r.cuttingDepth!) < avgDepth);
        const deepCuts = validRows.filter(r => Math.abs(r.cuttingDepth!) >= avgDepth);

        const avgGapShallow = shallowCuts.length > 0 ? shallowCuts.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / shallowCuts.length : 0;
        const avgGapDeep = deepCuts.length > 0 ? deepCuts.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / deepCuts.length : 0;

        let correlationType: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' = 'NEUTRAL';
        let impactDescription = '';

        if (avgGapDeep > avgGapShallow + 5) {
            correlationType = 'NEGATIVE';
            impactDescription = `Depth of cut lebih dalam (≥${avgDepth.toFixed(1)}mm) cenderung kurang akurat (${avgGapDeep.toFixed(1)}% vs ${avgGapShallow.toFixed(1)}%)`;
        } else {
            correlationType = 'NEUTRAL';
            impactDescription = `Depth of cut tidak menunjukkan korelasi signifikan dengan akurasi waktu`;
        }

        return {
            parameter: 'Depth of Cut',
            correlation_type: correlationType,
            impact_description: impactDescription,
            optimal_range: `<${avgDepth.toFixed(1)}mm untuk akurasi optimal`,
            current_usage: `${Math.min(...depths).toFixed(1)}-${Math.max(...depths).toFixed(1)}mm (avg: ${avgDepth.toFixed(1)}mm)`,
            recommendation: correlationType === 'NEGATIVE'
                ? 'Kurangi depth of cut untuk operasi yang memerlukan akurasi tinggi'
                : 'Depth of cut saat ini sudah optimal',
            confidence: Math.min(100, validRows.length * 4)
        };
    }
}

/**
 * Root Cause Analyzer
 * Identifies root causes of performance issues
 */
export class RootCauseAnalyzer {
    /**
     * Analyze root causes
     */
    analyzeRootCauses(rows: RowData[], problems: ProblemPattern[]): RootCauseAnalysis[] {
        const rootCauses: RootCauseAnalysis[] = [];

        // Analyze high time deviation
        const highDeviationRows = rows.filter(r => r.gapRate != null && Math.abs(r.gapRate) > 20);
        if (highDeviationRows.length > 0) {
            const causes: RootCauseAnalysis['root_causes'] = [];

            // Check for low RPM
            const lowRPMRows = highDeviationRows.filter(r => r.rpm && r.rpm < 1500);
            if (lowRPMRows.length > 0) {
                // Calculate actual average delay for low RPM programs
                const avgDelayPct = lowRPMRows.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / lowRPMRows.length;
                const allRPMs = lowRPMRows.map(r => r.rpm!);
                const avgLowRPM = Math.round(allRPMs.reduce((a, b) => a + b, 0) / allRPMs.length);

                causes.push({
                    cause: `RPM terlalu rendah (<1500, avg: ${avgLowRPM})`,
                    evidence: [
                        `${lowRPMRows.length} dari ${highDeviationRows.length} program dengan deviation tinggi menggunakan RPM rendah`,
                        `Program dengan RPM rendah rata-rata ${avgDelayPct.toFixed(1)}% deviasi dari plan`
                    ],
                    confidence: Math.min(95, (lowRPMRows.length / highDeviationRows.length) * 100)
                });
            }

            // Check for problems
            const withProblems = highDeviationRows.filter(r => r.problemCategory || r.problemDesc).length;
            if (withProblems > 0) {
                causes.push({
                    cause: 'Masalah operasional (tool, material, dll)',
                    evidence: [
                        `${withProblems} dari ${highDeviationRows.length} program dengan deviation tinggi memiliki problem log`,
                        `Problem paling sering: ${problems[0]?.problem_description || 'N/A'}`
                    ],
                    confidence: Math.min(90, (withProblems / highDeviationRows.length) * 100)
                });
            }

            if (causes.length > 0) {
                rootCauses.push({
                    issue: 'Time Deviation Tinggi (>20%)',
                    frequency: highDeviationRows.length,
                    avg_impact_percent: highDeviationRows.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / highDeviationRows.length,
                    root_causes: causes,
                    corrective_actions: [
                        'Review dan standardisasi parameter RPM minimal 1500',
                        'Implementasi preventive maintenance untuk tool',
                        'Training operator untuk problem identification',
                        'Setup parameter monitoring system'
                    ]
                });
            }
        }

        return rootCauses;
    }
}

export const timeDeviationAnalyzer = new TimeDeviationAnalyzer();
export const problemPatternAnalyzer = new ProblemPatternAnalyzer();
export const parameterCorrelationAnalyzer = new ParameterCorrelationAnalyzer();
export const rootCauseAnalyzer = new RootCauseAnalyzer();
