// Enhanced Fuzzy Logic Engine for CNC Expert System
import { supabase } from './supabase';

// ============================================
// FUZZY LOGIC MEMBERSHIP FUNCTIONS
// ============================================

// Generic triangular membership function
const triangular = (x: number, a: number, b: number, c: number): number => {
    if (x <= a || x >= c) return 0;
    if (x === b) return 1;
    if (x < b) return (x - a) / (b - a);
    return (c - x) / (c - b);
};

// Generic trapezoidal membership function
const trapezoidal = (x: number, a: number, b: number, c: number, d: number): number => {
    if (x <= a || x >= d) return 0;
    if (x >= b && x <= c) return 1;
    if (x < b) return (x - a) / (b - a);
    return (d - x) / (d - c);
};

// ============================================
// 1. TOOL EFFICIENCY SCORING
// ============================================

interface ToolData {
    toolType: string;
    toolCategory: string;
    toolChangeType: string;
    toolDiameter: number;
    cuttingDepth: number;
    rpm: number;
    feedRate: number;
}

export const calculateToolEfficiency = (tool: ToolData): { score: number; level: string; recommendations: string[] } => {
    const recommendations: string[] = [];

    // Fuzzy variables
    let toolMatchScore = 0;
    let changeEfficiencyScore = 0;
    let parameterScore = 0;

    // 1. Tool Type Match (based on operation)
    if (tool.toolCategory === 'DRILLING' && tool.toolType === 'DRILL') {
        toolMatchScore = 100;
    } else if (tool.toolCategory === 'Z-Level Milling' && tool.toolType === 'FINISH') {
        toolMatchScore = 100;
    } else if (tool.toolCategory === 'DRILLING' && tool.toolType === 'FINISH') {
        toolMatchScore = 60;
        recommendations.push('Consider using DRILL tool for drilling operations');
    } else {
        toolMatchScore = 40;
        recommendations.push('Tool type may not be optimal for this operation');
    }

    // 2. Tool Change Efficiency
    if (tool.toolChangeType === 'AUTOMATIC') {
        changeEfficiencyScore = 100;
    } else if (tool.toolChangeType === 'MANUAL') {
        changeEfficiencyScore = 60;
        recommendations.push('Automatic tool changer would improve efficiency');
    } else {
        changeEfficiencyScore = 50;
    }

    // 3. Parameter Optimization (RPM vs Diameter)
    const optimalRPM = tool.toolDiameter > 0 ? (3000 / tool.toolDiameter) * 100 : 1000;
    const rpmDeviation = Math.abs(tool.rpm - optimalRPM) / optimalRPM;

    if (rpmDeviation < 0.1) {
        parameterScore = 100;
    } else if (rpmDeviation < 0.2) {
        parameterScore = 80;
    } else if (rpmDeviation < 0.3) {
        parameterScore = 60;
        recommendations.push(`Consider adjusting RPM to ~${Math.round(optimalRPM)} for optimal performance`);
    } else {
        parameterScore = 40;
        recommendations.push(`RPM significantly deviates from optimal (~${Math.round(optimalRPM)})`);
    }

    // Fuzzy aggregation (weighted average)
    const finalScore = (toolMatchScore * 0.4 + changeEfficiencyScore * 0.3 + parameterScore * 0.3);

    // Defuzzification
    let level = 'Poor';
    if (finalScore >= 85) level = 'Excellent';
    else if (finalScore >= 70) level = 'Good';
    else if (finalScore >= 50) level = 'Fair';

    return { score: Math.round(finalScore), level, recommendations };
};

// ============================================
// 2. CUTTING PARAMETER OPTIMIZATION
// ============================================

interface CuttingParams {
    rpm: number;
    feedRate: number;
    depth: number;
    materialType?: string;
    toolType?: string;
}

export const calculateParameterEfficiency = (params: CuttingParams): { score: number; level: string; recommendations: string[] } => {
    const recommendations: string[] = [];

    // Fuzzy membership for RPM (Low, Medium, High)
    const rpmLow = trapezoidal(params.rpm, 0, 0, 800, 1200);
    const rpmMedium = triangular(params.rpm, 800, 1500, 2200);
    const rpmHigh = trapezoidal(params.rpm, 1800, 2500, 5000, 5000);

    // Fuzzy membership for Feed Rate (Slow, Normal, Fast)
    const feedSlow = trapezoidal(params.feedRate, 0, 0, 70, 85);
    const feedNormal = triangular(params.feedRate, 80, 100, 120);
    const feedFast = trapezoidal(params.feedRate, 110, 130, 200, 200);

    // Fuzzy membership for Depth (Shallow, Medium, Deep)
    const depthShallow = trapezoidal(Math.abs(params.depth), 0, 0, 10, 15);
    const depthMedium = triangular(Math.abs(params.depth), 12, 20, 28);
    const depthDeep = trapezoidal(Math.abs(params.depth), 25, 35, 100, 100);

    // Fuzzy rules
    let efficiencyScore = 0;

    // Rule 1: High RPM + Fast Feed + Shallow Depth = Excellent (finishing)
    const rule1 = Math.min(rpmHigh, feedFast, depthShallow);
    efficiencyScore = Math.max(efficiencyScore, rule1 * 100);

    // Rule 2: Medium RPM + Normal Feed + Medium Depth = Good (general)
    const rule2 = Math.min(rpmMedium, feedNormal, depthMedium);
    efficiencyScore = Math.max(efficiencyScore, rule2 * 90);

    // Rule 3: Low RPM + Slow Feed + Deep Depth = Fair (heavy cutting)
    const rule3 = Math.min(rpmLow, feedSlow, depthDeep);
    efficiencyScore = Math.max(efficiencyScore, rule3 * 70);

    // Rule 4: Mismatched combinations = Poor
    const rule4 = Math.min(rpmHigh, feedSlow, depthDeep);
    if (rule4 > 0.3) {
        efficiencyScore = Math.min(efficiencyScore, 50);
        recommendations.push('Parameter combination is inefficient - high RPM with slow feed and deep cut');
    }

    // Generate recommendations
    if (params.feedRate < 85 && params.rpm > 1800) {
        recommendations.push('Feed rate can be increased for better efficiency');
    }
    if (params.rpm < 1000 && Math.abs(params.depth) < 15) {
        recommendations.push('RPM can be increased for shallow cuts');
    }
    if (Math.abs(params.depth) > 30 && params.feedRate > 110) {
        recommendations.push('Consider reducing feed rate for deep cuts to avoid tool wear');
    }

    const level = efficiencyScore >= 85 ? 'Excellent' : efficiencyScore >= 70 ? 'Good' : efficiencyScore >= 50 ? 'Fair' : 'Poor';

    return { score: Math.round(efficiencyScore), level, recommendations };
};

// ============================================
// 3. PROGRAM COMPLEXITY SCORING
// ============================================

interface ProgramData {
    toolChangeCount: number;
    totalDepth: number;
    feedRateVariation: number;
    timeDeviation: number;
    programCount: number;
}

export const calculateComplexity = (program: ProgramData): { score: number; level: string; riskLevel: string } => {
    // Fuzzy membership for tool changes (Few, Many, Excessive)
    const toolChangeFew = trapezoidal(program.toolChangeCount, 0, 0, 3, 5);
    const toolChangeMany = triangular(program.toolChangeCount, 4, 8, 12);
    const toolChangeExcessive = trapezoidal(program.toolChangeCount, 10, 15, 50, 50);

    // Fuzzy membership for depth variation
    const depthLow = trapezoidal(program.totalDepth, 0, 0, 50, 100);
    const depthMedium = triangular(program.totalDepth, 80, 150, 220);
    const depthHigh = trapezoidal(program.totalDepth, 200, 300, 1000, 1000);

    // Fuzzy membership for time deviation
    const deviationLow = trapezoidal(program.timeDeviation, 0, 0, 5, 10);
    const deviationMedium = triangular(program.timeDeviation, 8, 15, 22);
    const deviationHigh = trapezoidal(program.timeDeviation, 20, 30, 100, 100);

    // Complexity rules
    let complexityScore = 0;

    // Simple program
    const simple = Math.min(toolChangeFew, depthLow, deviationLow);
    complexityScore = Math.max(complexityScore, simple * 30);

    // Medium complexity
    const medium = Math.min(toolChangeMany, depthMedium, deviationMedium);
    complexityScore = Math.max(complexityScore, medium * 60);

    // High complexity
    const complex = Math.min(toolChangeExcessive, depthHigh, deviationHigh);
    complexityScore = Math.max(complexityScore, complex * 90);

    const level = complexityScore >= 70 ? 'High' : complexityScore >= 40 ? 'Medium' : 'Low';
    const riskLevel = complexityScore >= 70 ? 'High Risk' : complexityScore >= 40 ? 'Medium Risk' : 'Low Risk';

    return { score: Math.round(complexityScore), level, riskLevel };
};

// ============================================
// 4. TIME PREDICTION WITH CONFIDENCE
// ============================================

interface HistoricalData {
    programName: string;
    avgActualTime: number;
    historyCount: number;
    avgDeviation: number;
}

export const predictTime = async (programName: string, planTime: number): Promise<{
    predictedTime: number;
    confidence: number;
    range: { min: number; max: number };
    recommendation: string;
}> => {
    // Get historical data
    const { data: historical } = await supabase
        .from('master_programs')
        .select('average_actual_time, history_count')
        .eq('program_name', programName)
        .maybeSingle();

    if (!historical || historical.history_count < 3) {
        return {
            predictedTime: planTime,
            confidence: 30,
            range: { min: planTime * 0.8, max: planTime * 1.3 },
            recommendation: 'Limited historical data - prediction based on plan time'
        };
    }

    const avgTime = historical.average_actual_time;
    const count = historical.history_count;

    // Confidence based on history count (fuzzy)
    const confidenceLow = trapezoidal(count, 0, 0, 3, 5);
    const confidenceMedium = triangular(count, 4, 8, 12);
    const confidenceHigh = trapezoidal(count, 10, 15, 100, 100);

    let confidence = 0;
    if (confidenceHigh > 0.5) confidence = 85 + (confidenceHigh * 15);
    else if (confidenceMedium > 0.5) confidence = 60 + (confidenceMedium * 25);
    else confidence = 30 + (confidenceLow * 30);

    // Calculate prediction range
    const deviation = Math.abs(avgTime - planTime) / planTime;
    const rangePercent = Math.max(0.1, Math.min(0.3, deviation));

    const predictedTime = avgTime;
    const range = {
        min: avgTime * (1 - rangePercent),
        max: avgTime * (1 + rangePercent)
    };

    let recommendation = '';
    if (confidence >= 80) {
        recommendation = `High confidence prediction based on ${count} historical runs`;
    } else if (confidence >= 60) {
        recommendation = `Moderate confidence - consider ${count} previous runs`;
    } else {
        recommendation = `Low confidence - only ${count} historical data points`;
    }

    return { predictedTime, confidence: Math.round(confidence), range, recommendation };
};

// ============================================
// 5. EXECUTION EFFICIENCY (NEW)
// ============================================

export const calculateExecutionEfficiency = (timeDeviation: number): { score: number; level: string; recommendations: string[] } => {
    const recommendations: string[] = [];
    const absDev = Math.abs(timeDeviation);

    // Stricter penalties for execution deviation
    let score = 0;

    // Fuzzy logic for execution score
    if (absDev <= 5) score = 100;
    else if (absDev <= 10) score = 85;
    else if (absDev <= 15) score = 65;
    else if (absDev <= 20) score = 45;
    else if (absDev <= 30) score = 25;
    else score = 10;

    // Defuzzification
    let level = 'Poor';
    if (score >= 90) level = 'Excellent';
    else if (score >= 75) level = 'Good';
    else if (score >= 50) level = 'Fair';

    if (absDev > 10) {
        recommendations.push(`Significant time deviation (${absDev.toFixed(1)}%) detected`);
        recommendations.push('Review setup process and operator logs for interruptions');
    }
    if (absDev > 20) {
        recommendations.push('CRITICAL: Execution time varies severely from plan. Immediate investigation required.');
    }

    return { score, level, recommendations };
};

// ============================================
// 6. COMPREHENSIVE EXPERT ANALYSIS
// ============================================

export interface ExpertAnalysis {
    toolEfficiency: { score: number; level: string; recommendations: string[] };
    parameterEfficiency: { score: number; level: string; recommendations: string[] };
    executionEfficiency: { score: number; level: string; recommendations: string[] }; // Added
    complexity: { score: number; level: string; riskLevel: string };
    timePrediction: { predictedTime: number; confidence: number; range: { min: number; max: number }; recommendation: string };
    overallScore: number;
    overallLevel: string;
    criticalIssues: string[];
    suggestions: string[];
}

export const performExpertAnalysis = async (
    toolData: ToolData,
    cuttingParams: CuttingParams,
    programData: ProgramData,
    programName: string,
    planTime: number
): Promise<ExpertAnalysis> => {
    const toolEfficiency = calculateToolEfficiency(toolData);
    const parameterEfficiency = calculateParameterEfficiency(cuttingParams);
    const executionEfficiency = calculateExecutionEfficiency(programData.timeDeviation); // Analyze real execution
    const complexity = calculateComplexity(programData);
    const timePrediction = await predictTime(programName, planTime);

    // Overall score (weighted average) - HEAVILY WEIGHTED ON EXECUTION
    const overallScore = Math.round(
        toolEfficiency.score * 0.2 +          // 20% Theory
        parameterEfficiency.score * 0.2 +     // 20% Theory
        executionEfficiency.score * 0.4 +     // 40% REALITY (Execution)
        (100 - complexity.score) * 0.1 +      // 10% Complexity Risk
        timePrediction.confidence * 0.1       // 10% Historical Confidence
    );

    const overallLevel = overallScore >= 85 ? 'Excellent' : overallScore >= 70 ? 'Good' : overallScore >= 50 ? 'Fair' : 'Poor';

    // Collect critical issues
    const criticalIssues: string[] = [];
    if (executionEfficiency.score < 50) criticalIssues.push(`Poor Execution Stability (Deviation: ${programData.timeDeviation.toFixed(1)}%)`);
    if (toolEfficiency.score < 50) criticalIssues.push('Tool efficiency is poor');
    if (parameterEfficiency.score < 50) criticalIssues.push('Cutting parameters need optimization');
    if (complexity.score > 70) criticalIssues.push('Program complexity is high - increased risk');
    if (timePrediction.confidence < 50) criticalIssues.push('Time prediction has low confidence');

    // Collect all suggestions
    const suggestions = [
        ...executionEfficiency.recommendations,
        ...toolEfficiency.recommendations,
        ...parameterEfficiency.recommendations,
    ];

    return {
        toolEfficiency,
        parameterEfficiency,
        executionEfficiency,
        complexity,
        timePrediction,
        overallScore,
        overallLevel,
        criticalIssues,
        suggestions: suggestions.slice(0, 5), // Top 5 suggestions
    };
};

// ============================================
// BACKWARD COMPATIBILITY FUNCTIONS

// Simple row performance (2 params version)
export const calculateRowPerformance = (gapRate: number, feedRate: number): number => {
    const gapScore = Math.max(0, 100 - Math.abs(gapRate));
    const feedScore = Math.max(0, 100 - Math.abs(100 - feedRate));
    return (gapScore * 0.6 + feedScore * 0.4);
};
// ============================================



// ============================================
// TOLERANCE CONFIGURATION
// ============================================

export interface ToleranceConfig {
    gapExcellentMax: number;
    gapGoodMax: number;
    gapWarningMax: number;
    feedOptimalMin: number;
    feedOptimalMax: number;
    feedAcceptableMin: number;
    feedAcceptableMax: number;
    scoreExcellentMin: number;
    scoreGoodMin: number;
    scoreFairMin: number;
}

export const DEFAULT_TOLERANCE: ToleranceConfig = {
    gapExcellentMax: 5,
    gapGoodMax: 10,
    gapWarningMax: 25,
    feedOptimalMin: 95,
    feedOptimalMax: 105,
    feedAcceptableMin: 80,
    feedAcceptableMax: 120,
    scoreExcellentMin: 90,
    scoreGoodMin: 75,
    scoreFairMin: 50
};

// ============================================
// PERFORMANCE CALCULATION HELPERS
// ============================================

/**
 * Calculate performance score for a single row
 * @param gapRate - Gap rate percentage
 * @param feedRate - Feed rate percentage
 * @returns Performance score (0-100)
 */
export const calculatePerformance = (gapRate: number, feedRate: number): number => {
    const absGap = Math.abs(gapRate);

    // Gap score (0-50 points) - STRICTER PENALTIES
    let gapScore = 50;
    if (absGap <= 5) gapScore = 50;        // Excellent (0-5%)
    else if (absGap <= 10) gapScore = 40;  // Good (5-10%)
    else if (absGap <= 15) gapScore = 25;  // Fair (10-15%) - Drop significantly
    else if (absGap <= 25) gapScore = 10;  // Poor (15-25%)
    else gapScore = 0;                     // Critical (>25%)

    // Feed score (0-50 points) - STRICTER PENALTIES
    let feedScore = 50;
    const feedDev = Math.abs(100 - feedRate);
    if (feedDev <= 2) feedScore = 50;      // Perfect (98-102%)
    else if (feedDev <= 5) feedScore = 45; // Good (95-105%)
    else if (feedDev <= 10) feedScore = 30;// Fair (90-110%)
    else if (feedDev <= 20) feedScore = 10;// Poor (80-120%)
    else feedScore = 0;                    // Critical

    return gapScore + feedScore;
};

/**
 * Get performance label and color from score
 * @param score - Performance score (0-100)
 * @returns Label info with text and color
 */
export const getPerformanceLabel = (score: number): { label: string; color: string } => {
    if (score >= 90) return { label: 'Excellent', color: 'text-green-600' };
    if (score >= 75) return { label: 'Good', color: 'text-blue-600' };
    if (score >= 60) return { label: 'Fair', color: 'text-yellow-600' };
    return { label: 'Poor', color: 'text-red-600' };
};

