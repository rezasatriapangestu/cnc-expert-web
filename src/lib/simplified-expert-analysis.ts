// ============================================
// Pattern-Based Expert Analysis - Enhanced Version
// Comprehensive analysis using ALL available data
// ============================================

import type { RowData } from '../pages/NCSheetForm';
import {
    patternExtractor,
    outlierDetector,
    bestPracticeFinder,
    type PatternBasedAnalysis,
    type OutlierDetection
} from './pattern-based-expert';

import {
    timeDeviationAnalyzer,
    problemPatternAnalyzer,
    parameterCorrelationAnalyzer,
    rootCauseAnalyzer
} from './enhanced-analyzers';

/**
 * Perform Comprehensive Pattern-Based Expert Analysis
 * Analyzes ALL available data without requiring material or machine input
 * 
 * @param rows - Array of NC sheet rows
 * @returns Complete expert analysis with all insights
 */
export async function performPatternBasedAnalysis(
    rows: RowData[]
): Promise<PatternBasedAnalysis> {

    // Filter valid rows
    const validRows = rows.filter(r =>
        (r.rpm != null && r.rpm > 0) ||
        (r.feedValue != null && r.feedValue > 0) ||
        (r.planTime && r.actualTime) // Allow time-only analysis without machine params
    );

    if (validRows.length === 0) {
        return createEmptyAnalysis();
    }

    // Calculate averages for reference
    const avgRPM = calculateAverage(validRows.map(r => r.rpm).filter(v => v != null) as number[]);
    const avgFeed = calculateAverage(validRows.map(r => r.feedValue).filter(v => v != null) as number[]);

    // Step 1: Basic Pattern Analysis
    const patterns = patternExtractor.analyzePatterns(validRows);
    const outliers = outlierDetector.detectOutliers(validRows, patterns);
    const best_practices = bestPracticeFinder.findBestPractices(validRows, patterns);

    // Step 2: Enhanced Time Deviation Analysis
    const timeDeviations = timeDeviationAnalyzer.analyzeTimeDeviations(rows, avgRPM, avgFeed);
    const timeDeviationSummary = analyzeTimeDeviationSummary(timeDeviations);

    // Step 3: Problem Pattern Analysis
    const problemPatterns = problemPatternAnalyzer.analyzeProblemPatterns(rows);
    const problemSummary = analyzeProblemSummary(problemPatterns, rows);

    // Step 4: Parameter Correlation Analysis
    const correlations = parameterCorrelationAnalyzer.analyzeCorrelations(rows);
    const correlationInsights = generateCorrelationInsights(correlations);

    // Step 5: Root Cause Analysis
    const rootCauses = rootCauseAnalyzer.analyzeRootCauses(rows, problemPatterns);

    // Step 6: Predictive Insights
    const predictiveInsights = generatePredictiveInsights(rows, correlations, problemPatterns);

    // Step 7: Calculate overall score
    const { score, level, breakdown } = calculateOverallScore(validRows.length, outliers, patterns, timeDeviations, problemPatterns);

    // Step 8: Generate insights
    const { strengths, warnings } = generateInsights(validRows, patterns, outliers, best_practices, timeDeviations, problemPatterns);

    return {
        overall_score: score,
        overall_level: level,
        score_breakdown: breakdown,
        patterns,
        outliers,
        best_practices,
        strengths,
        warnings,

        // Enhanced Analysis
        time_deviation_analysis: {
            summary: timeDeviationSummary,
            insights: generateTimeDeviationInsights(timeDeviationSummary, timeDeviations)
        },
        problem_analysis: problemSummary,
        parameter_correlations: {
            correlations,
            insights: correlationInsights
        },
        root_causes: rootCauses,
        predictive_insights: predictiveInsights,

        analyzed_at: new Date().toISOString()
    };
}

/**
 * Create empty analysis for insufficient data
 */
function createEmptyAnalysis(): PatternBasedAnalysis {
    return {
        overall_score: 50,
        overall_level: 'Insufficient Data',
        score_breakdown: {
            base: 50,
            outliers: { critical: 0, warning: 0, info: 0 },
            time_deviation: 0,
            problems: 0,
            consistency: 0
        },
        patterns: [],
        outliers: [],
        best_practices: [],
        strengths: [],
        warnings: ['Not enough data for analysis. Need at least RPM or Feed values.'],
        time_deviation_analysis: {
            summary: {
                total_programs: 0,
                on_time_count: 0,
                delayed_count: 0,
                early_count: 0,
                avg_deviation_percent: 0,
                worst_performers: [],
                best_performers: []
            },
            insights: []
        },
        problem_analysis: {
            total_problems: 0,
            total_time_lost_seconds: 0,
            patterns: [],
            insights: []
        },
        parameter_correlations: {
            correlations: [],
            insights: []
        },
        root_causes: [],
        predictive_insights: [],
        analyzed_at: new Date().toISOString()
    };
}

/**
 * Calculate average of numbers
 */
function calculateAverage(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Analyze time deviation summary
 */
function analyzeTimeDeviationSummary(deviations: any[]) {
    const total = deviations.length;
    const onTime = deviations.filter(d => Math.abs(d.deviation_percent) <= 10).length;
    const delayed = deviations.filter(d => d.deviation_percent > 10).length;
    const early = deviations.filter(d => d.deviation_percent < -10).length;
    const avgDeviation = total > 0
        ? deviations.reduce((sum, d) => sum + Math.abs(d.deviation_percent), 0) / total
        : 0;

    const worst = [...deviations]
        .sort((a, b) => Math.abs(b.deviation_percent) - Math.abs(a.deviation_percent))
        .slice(0, 5);

    const best = [...deviations]
        .sort((a, b) => Math.abs(a.deviation_percent) - Math.abs(b.deviation_percent))
        .slice(0, 5);

    return {
        total_programs: total,
        on_time_count: onTime,
        delayed_count: delayed,
        early_count: early,
        avg_deviation_percent: Math.round(avgDeviation * 10) / 10,
        worst_performers: worst,
        best_performers: best
    };
}

/**
 * Generate time deviation insights
 */
function generateTimeDeviationInsights(summary: any, deviations: any[]): string[] {
    const insights: string[] = [];

    const onTimePercent = (summary.on_time_count / summary.total_programs) * 100;
    if (onTimePercent >= 80) {
        insights.push(`Excellent time accuracy: ${onTimePercent.toFixed(0)}% programs on-time (±10%)`);
    } else if (onTimePercent >= 60) {
        insights.push(`Good time accuracy: ${onTimePercent.toFixed(0)}% programs on-time`);
    } else {
        insights.push(`Time accuracy needs improvement: only ${onTimePercent.toFixed(0)}% programs on-time`);
    }

    if (summary.delayed_count > summary.early_count * 2) {
        insights.push(`Programs tend to run slower than planned (${summary.delayed_count} delayed vs ${summary.early_count} early)`);
    }

    if (summary.worst_performers.length > 0) {
        const worstDeviation = Math.abs(summary.worst_performers[0].deviation_percent);
        if (worstDeviation > 50) {
            insights.push(`Critical: Worst program deviates ${worstDeviation.toFixed(0)}% from plan - immediate action required`);
        }
    }

    return insights;
}

/**
 * Analyze problem summary
 */
function analyzeProblemSummary(patterns: any[], rows: RowData[]) {
    const totalProblems = patterns.reduce((sum, p) => sum + p.occurrence_count, 0);
    const totalTimeLost = patterns.reduce((sum, p) => sum + p.total_time_lost_seconds, 0);

    const insights: string[] = [];

    if (totalProblems === 0) {
        insights.push('No problems recorded - excellent operational performance');
    } else {
        insights.push(`${totalProblems} problems recorded across ${patterns.length} categories`);

        if (patterns.length > 0) {
            const topProblem = patterns[0];
            insights.push(`Most common: "${topProblem.problem_description}" (${topProblem.occurrence_count}x, avg impact: ${topProblem.avg_time_impact_percent.toFixed(1)}%)`);
        }

        const hoursLost = Math.floor(totalTimeLost / 3600);
        if (hoursLost > 0) {
            insights.push(`Total time lost to problems: ${hoursLost} hours ${Math.floor((totalTimeLost % 3600) / 60)} minutes`);
        }
    }

    return {
        total_problems: totalProblems,
        total_time_lost_seconds: totalTimeLost,
        patterns,
        insights
    };
}

/**
 * Generate correlation insights
 */
function generateCorrelationInsights(correlations: any[]): string[] {
    const insights: string[] = [];

    for (const corr of correlations) {
        if (corr.confidence >= 70) {
            insights.push(`${corr.parameter}: ${corr.impact_description}`);
        }
    }

    if (insights.length === 0) {
        insights.push('Insufficient data for strong parameter correlations');
    }

    return insights;
}

/**
 * Generate predictive insights
 */
function generatePredictiveInsights(rows: RowData[], correlations: any[], problems: any[]): string[] {
    const insights: string[] = [];

    // RPM prediction with actual data
    const rpmCorr = correlations.find(c => c.parameter === 'RPM');
    if (rpmCorr && rpmCorr.correlation_type === 'POSITIVE') {
        insights.push(`Programs with ${rpmCorr.optimal_range} tend to complete closer to plan time`);
    } else if (rpmCorr && rpmCorr.correlation_type === 'NEGATIVE') {
        // Calculate actual deviation for low RPM programs
        const lowRPMThreshold = parseInt(rpmCorr.current_usage.split('-')[0] || '1500');
        const lowRPMRows = rows.filter(r => r.rpm != null && r.rpm < lowRPMThreshold && r.gapRate != null);

        if (lowRPMRows.length > 0) {
            const avgLowRPMDeviation = lowRPMRows.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / lowRPMRows.length;
            insights.push(`Low RPM programs (<${lowRPMThreshold}) are likely to deviate by ${avgLowRPMDeviation.toFixed(0)}% from plan time`);
        } else {
            insights.push(`Low RPM programs may have higher time deviation - increase RPM for better accuracy`);
        }
    }

    // Feed prediction
    const feedCorr = correlations.find(c => c.parameter === 'Feed Rate');
    if (feedCorr && feedCorr.correlation_type === 'POSITIVE') {
        insights.push(`Optimal feed rate (${feedCorr.optimal_range}) correlates with better time accuracy`);
    }

    // Problem prediction with actual recurrence data
    if (problems.length > 0) {
        const topProblem = problems[0];
        if (topProblem.occurrence_count >= 3) {
            const recurrenceRate = ((topProblem.occurrence_count / rows.length) * 100).toFixed(1);
            insights.push(`"${topProblem.problem_description}" occurs in ${recurrenceRate}% of programs (${topProblem.affected_operations.join(', ')} operations)`);
        }
    }

    // General prediction based on actual average gap
    const rowsWithGap = rows.filter(r => r.gapRate != null);
    if (rowsWithGap.length > 0) {
        const avgGap = rowsWithGap.reduce((sum, r) => sum + Math.abs(r.gapRate!), 0) / rowsWithGap.length;

        if (avgGap < 10) {
            insights.push(`Current parameter settings are well-optimized (avg ${avgGap.toFixed(1)}% deviation)`);
        } else if (avgGap > 20) {
            const improvementPotential = avgGap - 10; // Target 10% or less
            insights.push(`Significant improvement potential: reduce deviation by ${improvementPotential.toFixed(0)}% through parameter standardization`);
        }
    }

    return insights;
}

/**
 * Calculate enhanced overall score
 */
function calculateOverallScore(
    totalRows: number,
    outliers: OutlierDetection[],
    patterns: any[],
    timeDeviations: any[],
    problems: any[]
): { score: number; level: string; breakdown: any } {
    let score = 100;


    // Count outliers by severity (single pass optimization)
    const severityCounts = outliers.reduce((counts, o) => {
        counts[o.severity] = (counts[o.severity] || 0) + 1;
        return counts;
    }, {} as Record<string, number>);

    const breakdown = {
        base: 100,
        outliers: { critical: 0, warning: 0, info: 0 },
        time_deviation: 0,
        problems: 0,
        consistency: 0
    };

    // Deduct based on outlier percentage (not absolute count)
    const criticalPct = ((severityCounts.CRITICAL || 0) / totalRows) * 100;
    const warningPct = ((severityCounts.WARNING || 0) / totalRows) * 100;
    const infoPct = ((severityCounts.INFO || 0) / totalRows) * 100;

    const criticalPenalty = Math.min(30, criticalPct * 2.5);
    const warningPenalty = Math.min(15, warningPct * 1.5);
    const infoPenalty = Math.min(5, infoPct * 0.5);

    score -= criticalPenalty;
    score -= warningPenalty;
    score -= infoPenalty;

    breakdown.outliers.critical = -Math.round(criticalPenalty);
    breakdown.outliers.warning = -Math.round(warningPenalty);
    breakdown.outliers.info = -Math.round(infoPenalty);

    // Calculate average deviation
    const avgDeviation = timeDeviations.length > 0
        ? timeDeviations.reduce((sum, d) => sum + Math.abs(d.deviation_percent), 0) / timeDeviations.length
        : 0;

    // Deduct/bonus for time deviation - STRICTER EXECUTION PENALTY
    let timeImpact = 0;
    if (avgDeviation > 40) timeImpact = -60;        // Crushes score for >40% deviation
    else if (avgDeviation > 25) timeImpact = -50;   // Critical
    else if (avgDeviation > 15) timeImpact = -30;   // High
    else if (avgDeviation > 10) timeImpact = -15;   // Moderate
    else if (avgDeviation <= 5) timeImpact = 10;    // Bonus for precision

    score += timeImpact;
    breakdown.time_deviation = timeImpact;

    // Deduct for problems based on actual impact
    if (problems.length > 0) {
        const avgProblemImpact = problems.reduce((sum, p) => sum + p.avg_time_impact_percent, 0) / problems.length;
        const problemDeduction = Math.min(30, avgProblemImpact * 0.6); // Increased penalty weight
        score -= problemDeduction;
        breakdown.problems = -Math.round(problemDeduction);
    }

    // Bonus for consistency
    const rpmStdDevs = patterns.map(p => p.rpm_stats.stdDev || 0).filter(sd => sd > 0);
    if (rpmStdDevs.length > 0) {
        const avgStdDev = rpmStdDevs.reduce((a, b) => a + b, 0) / rpmStdDevs.length;
        let consistencyImpact = 0;
        if (avgStdDev < 150) consistencyImpact = 5;
        else if (avgStdDev > 600) consistencyImpact = -5;

        score += consistencyImpact;
        breakdown.consistency = consistencyImpact;
    }

    // Final score clamping
    score = Math.max(0, Math.min(100, Math.round(score)));

    // Determine level
    let level = 'Poor';
    if (score >= 90) level = 'Excellent';
    else if (score >= 75) level = 'Good';
    else if (score >= 60) level = 'Fair';

    return { score, level, breakdown };
}

/**
 * Generate enhanced insights
 */
function generateInsights(
    rows: RowData[],
    patterns: any[],
    outliers: OutlierDetection[],
    best_practices: any[],
    timeDeviations: any[],
    problems: any[]
): { strengths: string[]; warnings: string[] } {

    const strengths: string[] = [];
    const warnings: string[] = [];

    // Parameter consistency
    const avgStdDev = patterns.length > 0
        ? patterns.reduce((sum, p) => sum + (p.rpm_stats.stdDev || 0), 0) / patterns.length
        : 0;

    if (avgStdDev < 200) {
        strengths.push(`Parameter sangat konsisten (RPM std dev: ${Math.round(avgStdDev)})`);
    } else if (avgStdDev > 500) {
        warnings.push(`Parameter tidak konsisten (RPM std dev: ${Math.round(avgStdDev)}). Standardisasi diperlukan.`);
    }

    // Time accuracy
    const onTimePercent = timeDeviations.length > 0
        ? (timeDeviations.filter(d => Math.abs(d.deviation_percent) <= 10).length / timeDeviations.length) * 100
        : 0;

    if (onTimePercent >= 80) {
        strengths.push(`Akurasi waktu excellent (${onTimePercent.toFixed(0)}% programs on-time)`);
    } else if (onTimePercent < 60) {
        warnings.push(`Akurasi waktu perlu ditingkatkan (hanya ${onTimePercent.toFixed(0)}% programs on-time)`);
    }

    // Critical outliers
    const criticalCount = outliers.filter(o => o.severity === 'CRITICAL').length;
    if (criticalCount > 0) {
        warnings.push(`${criticalCount} parameter kritis menyimpang - perbaikan segera diperlukan`);
    }

    // Problems
    if (problems.length > 0) {
        const totalOccurrences = problems.reduce((sum, p) => sum + p.occurrence_count, 0);
        warnings.push(`${totalOccurrences} masalah tercatat dalam ${problems.length} kategori`);
    } else {
        strengths.push('Tidak ada masalah operasional tercatat');
    }

    // Best practices
    if (best_practices.length > 0) {
        warnings.push(`${best_practices.length} peluang optimisasi teridentifikasi`);
    }

    // Default
    if (strengths.length === 0 && warnings.length === 0) {
        strengths.push('Data cukup untuk analisis');
    }

    return { strengths, warnings };
}

/**
 * Generate summary text
 */
export function generateAnalysisSummary(analysis: PatternBasedAnalysis): string {
    const criticalCount = analysis.outliers.filter(o => o.severity === 'CRITICAL').length;
    const problemCount = analysis.problem_analysis.total_problems;
    const avgDeviation = analysis.time_deviation_analysis.summary.avg_deviation_percent;

    if (criticalCount > 0) {
        return `CRITICAL: ${criticalCount} critical parameters are significantly out of spec. ${problemCount} operational problems were recorded. Immediate technical review is required.`;
    }

    if (problemCount > 5) {
        return `HIGH ALERT: ${problemCount} operational issues detected. While parameters may be stable, the frequency of interruptions is affecting overall process quality.`;
    }

    if (analysis.overall_score >= 90) {
        return `EXCELLENT: The process is highly optimized with only ${avgDeviation}% average time deviation. Parameters are consistent and well-aligned with best practices.`;
    }

    if (analysis.overall_score >= 75) {
        return `GOOD: Stable performance with ${analysis.best_practices.length} optimization opportunities identified. Minor adjustments could further enhance efficiency.`;
    }

    return `IMPROVEMENT NEEDED: Performance score is below optimal. Focus on reducing the ${avgDeviation}% deviation and addressing identified warnings in the report.`;
}
