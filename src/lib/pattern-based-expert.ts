// ============================================
// Pattern-Based Expert System
// Analyzes NC sheet data without requiring material/machine input
// ============================================

import type { RowData } from '../pages/NCSheetForm';

/**
 * Statistical Summary for a parameter
 */
interface ParameterStats {
    min: number;
    max: number;
    avg: number;
    median: number;
    stdDev: number;
    count: number;
}

/**
 * Pattern Analysis Result
 */
interface PatternAnalysis {
    category: string;
    method?: string;
    toolType?: string;
    toolDiameter?: number;

    rpm_stats: ParameterStats;
    feed_stats: ParameterStats;
    time_accuracy: number; // Average gap rate

    sample_count: number;
}

/**
 * Outlier Detection Result
 */
export interface OutlierDetection {
    row_id: string;
    parameter: string; // 'RPM', 'Feed', 'Time'
    actual_value: number;
    expected_value: number;
    deviation_percent: number;
    severity: 'INFO' | 'WARNING' | 'CRITICAL';
    explanation: string;
    suggestion: string;
}

/**
 * Best Practice Recommendation
 */
interface BestPractice {
    context: string; // e.g., "CONTOUR CURVE + FINISH + End Mill 10mm"
    parameter: string;
    recommended_value: number;
    current_value: number;
    improvement_potential: string;
    based_on: string; // e.g., "5 best performing programs"
}

/**
 * Time Deviation Analysis
 */
export interface TimeDeviationAnalysis {
    program_id: string;
    program_name: string;
    plan_time: string;
    actual_time: string;
    deviation_percent: number;
    deviation_seconds: number;
    severity: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'CRITICAL';
    likely_causes: string[];
    parameters: {
        rpm?: number;
        feed?: number;
        depth?: number;
        rpm_vs_avg?: string;
        feed_vs_avg?: string;
    };
    problem?: string;
}

/**
 * Problem Pattern Analysis
 */
export interface ProblemPattern {
    problem_category: string;
    problem_description: string;
    occurrence_count: number;
    avg_time_impact_percent: number;
    total_time_lost_seconds: number;
    affected_operations: string[];
    common_parameters: {
        avg_rpm?: number;
        avg_feed?: number;
        avg_depth?: number;
    };
    recommendations: string[];
}

/**
 * Parameter Correlation Insight
 */
export interface ParameterCorrelation {
    parameter: string;
    correlation_type: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
    impact_description: string;
    optimal_range: string;
    current_usage: string;
    recommendation: string;
    confidence: number; // 0-100
}

/**
 * Root Cause Analysis
 */
export interface RootCauseAnalysis {
    issue: string;
    frequency: number;
    avg_impact_percent: number;
    root_causes: {
        cause: string;
        evidence: string[];
        confidence: number;
    }[];
    corrective_actions: string[];
}

/**
 * Pattern-Based Expert Analysis Result (Enhanced)
 */
export interface PatternBasedAnalysis {
    overall_score: number;
    overall_level: string;
    score_breakdown?: {
        base: number;
        outliers: { critical: number; warning: number; info: number };
        time_deviation: number;
        problems: number;
        consistency: number;
    };

    // Statistical insights
    patterns: PatternAnalysis[];

    // Issues detected
    outliers: OutlierDetection[];

    // Recommendations
    best_practices: BestPractice[];

    // Summary
    strengths: string[];
    warnings: string[];

    // ===== NEW: Enhanced Analysis =====

    // Plan vs Actual Deep Analysis
    time_deviation_analysis: {
        summary: {
            total_programs: number;
            on_time_count: number;
            delayed_count: number;
            early_count: number;
            avg_deviation_percent: number;
            worst_performers: TimeDeviationAnalysis[];
            best_performers: TimeDeviationAnalysis[];
        };
        insights: string[];
    };

    // Problem Pattern Analysis
    problem_analysis: {
        total_problems: number;
        total_time_lost_seconds: number;
        patterns: ProblemPattern[];
        insights: string[];
    };

    // Parameter Correlation
    parameter_correlations: {
        correlations: ParameterCorrelation[];
        insights: string[];
    };

    // Root Cause Analysis
    root_causes: RootCauseAnalysis[];

    // Predictive Insights
    predictive_insights: string[];

    analyzed_at: string;
}

/**
 * Statistical Analyzer
 * Calculates statistics for parameters
 */
export class StatisticalAnalyzer {
    /**
     * Calculate statistics for a set of values
     */
    calculateStats(values: number[]): ParameterStats {
        if (values.length === 0) {
            return { min: 0, max: 0, avg: 0, median: 0, stdDev: 0, count: 0 };
        }

        const sorted = [...values].sort((a, b) => a - b);
        const sum = values.reduce((a, b) => a + b, 0);
        const avg = sum / values.length;

        // Calculate standard deviation
        const squaredDiffs = values.map(v => Math.pow(v - avg, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
        const stdDev = Math.sqrt(variance);

        // Calculate median
        const mid = Math.floor(sorted.length / 2);
        const median = sorted.length % 2 === 0
            ? (sorted[mid - 1] + sorted[mid]) / 2
            : sorted[mid];

        return {
            min: sorted[0],
            max: sorted[sorted.length - 1],
            avg: Math.round(avg),
            median: Math.round(median),
            stdDev: Math.round(stdDev * 10) / 10,
            count: values.length
        };
    }

    /**
     * Check if value is an outlier (beyond 2 standard deviations)
     */
    isOutlier(value: number, stats: ParameterStats, threshold: number = 2): boolean {
        if (stats.stdDev === 0) return false;
        const zScore = Math.abs(value - stats.avg) / stats.stdDev;
        return zScore > threshold;
    }

    /**
     * Calculate deviation percentage
     */
    calculateDeviation(actual: number, expected: number): number {
        if (expected === 0) return 0;
        return Math.abs((actual - expected) / expected) * 100;
    }
}

/**
 * Pattern Extractor
 * Extracts patterns from NC sheet data
 */
export class PatternExtractor {
    private analyzer = new StatisticalAnalyzer();

    /**
     * Group rows by category, method, and tool
     */
    groupRows(rows: RowData[]): Map<string, RowData[]> {
        const groups = new Map<string, RowData[]>();

        for (const row of rows) {
            // Create grouping key
            const key = `${row.toolCategory || 'UNKNOWN'}|${row.toolMethod || 'UNKNOWN'}|${row.toolType || 'UNKNOWN'}`;

            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key)!.push(row);
        }

        return groups;
    }

    /**
     * Analyze patterns for each group
     */
    analyzePatterns(rows: RowData[]): PatternAnalysis[] {
        const groups = this.groupRows(rows);
        const patterns: PatternAnalysis[] = [];

        for (const [key, groupRows] of groups.entries()) {
            const [category, method, toolType] = key.split('|');

            // Extract RPM values
            const rpms = groupRows
                .map(r => r.rpm)
                .filter(v => v != null && v > 0) as number[];

            // Extract Feed values
            const feeds = groupRows
                .map(r => r.feedValue)
                .filter(v => v != null && v > 0) as number[];

            // Calculate time accuracy (gap rate)
            const gapRates = groupRows
                .map(r => r.gapRate)
                .filter(v => v != null) as number[];
            const avgGapRate = gapRates.length > 0
                ? gapRates.reduce((a, b) => a + b, 0) / gapRates.length
                : 0;

            if (rpms.length > 0 || feeds.length > 0) {
                patterns.push({
                    category,
                    method: method !== 'UNKNOWN' ? method : undefined,
                    toolType: toolType !== 'UNKNOWN' ? toolType : undefined,
                    rpm_stats: this.analyzer.calculateStats(rpms),
                    feed_stats: this.analyzer.calculateStats(feeds),
                    time_accuracy: Math.round(avgGapRate * 10) / 10,
                    sample_count: groupRows.length
                });
            }
        }

        return patterns;
    }
}

/**
 * Outlier Detector
 * Detects unusual parameters
 */
export class OutlierDetector {
    private analyzer = new StatisticalAnalyzer();

    /**
     * Detect outliers in rows based on patterns
     */
    detectOutliers(rows: RowData[], patterns: PatternAnalysis[]): OutlierDetection[] {
        const outliers: OutlierDetection[] = [];

        for (const row of rows) {
            // Find matching pattern
            const pattern = patterns.find(p =>
                p.category === row.toolCategory &&
                p.method === row.toolMethod &&
                p.toolType === row.toolType
            );

            if (!pattern || pattern.sample_count < 3) continue;

            // Check RPM
            if (row.rpm && pattern.rpm_stats.count >= 3) {
                const deviation = this.analyzer.calculateDeviation(row.rpm, pattern.rpm_stats.avg);

                if (deviation > 30) {
                    const severity = deviation > 50 ? 'CRITICAL' : deviation > 40 ? 'WARNING' : 'INFO';
                    outliers.push({
                        row_id: row.id,
                        parameter: 'RPM',
                        actual_value: row.rpm,
                        expected_value: pattern.rpm_stats.avg,
                        deviation_percent: Math.round(deviation),
                        severity,
                        explanation: `RPM ${row.rpm} deviates ${Math.round(deviation)}% from average ${pattern.rpm_stats.avg} for ${pattern.category} ${pattern.method || ''}`,
                        suggestion: `Consider adjusting RPM to ${pattern.rpm_stats.avg} (based on ${pattern.sample_count} similar programs)`
                    });
                }
            }

            // Check Feed
            if (row.feedValue && pattern.feed_stats.count >= 3) {
                const deviation = this.analyzer.calculateDeviation(row.feedValue, pattern.feed_stats.avg);

                if (deviation > 40) {
                    const severity = deviation > 60 ? 'CRITICAL' : deviation > 50 ? 'WARNING' : 'INFO';
                    outliers.push({
                        row_id: row.id,
                        parameter: 'Feed',
                        actual_value: row.feedValue,
                        expected_value: pattern.feed_stats.avg,
                        deviation_percent: Math.round(deviation),
                        severity,
                        explanation: `Feed ${row.feedValue} deviates ${Math.round(deviation)}% from average ${pattern.feed_stats.avg} for ${pattern.category} ${pattern.method || ''}`,
                        suggestion: `Consider adjusting Feed to ${pattern.feed_stats.avg} (based on ${pattern.sample_count} similar programs)`
                    });
                }
            }
        }

        return outliers;
    }
}

/**
 * Best Practice Finder
 * Finds optimal parameters from best performing programs
 */
export class BestPracticeFinder {
    /**
     * Find best practices from patterns
     */
    findBestPractices(rows: RowData[], patterns: PatternAnalysis[]): BestPractice[] {
        const practices: BestPractice[] = [];

        for (const pattern of patterns) {
            // Find rows matching this pattern
            const matchingRows = rows.filter(r =>
                r.toolCategory === pattern.category &&
                r.toolMethod === pattern.method &&
                r.toolType === pattern.toolType
            );

            if (matchingRows.length < 3) continue;

            // Find best performers (lowest absolute gap rate)
            const bestPerformers = matchingRows
                .filter(r => r.gapRate != null)
                .sort((a, b) => Math.abs(a.gapRate!) - Math.abs(b.gapRate!))
                .slice(0, Math.min(5, Math.ceil(matchingRows.length * 0.3)));

            if (bestPerformers.length === 0) continue;

            // Extract their average RPM
            const bestRPMs = bestPerformers
                .map(r => r.rpm)
                .filter(v => v != null && v > 0) as number[];

            if (bestRPMs.length > 0) {
                const avgBestRPM = Math.round(bestRPMs.reduce((a, b) => a + b, 0) / bestRPMs.length);

                // If significantly different from overall average
                const deviation = Math.abs(avgBestRPM - pattern.rpm_stats.avg) / pattern.rpm_stats.avg * 100;

                if (deviation > 15) {
                    practices.push({
                        context: `${pattern.category} ${pattern.method || ''} ${pattern.toolType || ''}`.trim(),
                        parameter: 'RPM',
                        recommended_value: avgBestRPM,
                        current_value: pattern.rpm_stats.avg,
                        improvement_potential: `Best performers use RPM ${avgBestRPM} with ${Math.abs(bestPerformers[0].gapRate || 0).toFixed(1)}% avg time accuracy`,
                        based_on: `${bestPerformers.length} best performing programs`
                    });
                }
            }
        }

        return practices;
    }
}

export const statisticalAnalyzer = new StatisticalAnalyzer();
export const patternExtractor = new PatternExtractor();
export const outlierDetector = new OutlierDetector();
export const bestPracticeFinder = new BestPracticeFinder();
