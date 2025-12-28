import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { supabase } from './supabase';
import { DEFAULT_TOLERANCE } from './fuzzy';
import type { ToleranceConfig } from './fuzzy';

interface ToleranceContextType {
    tolerance: ToleranceConfig;
    loading: boolean;
    refreshTolerance: () => Promise<void>;
}

const ToleranceContext = createContext<ToleranceContextType | undefined>(undefined);

export function ToleranceProvider({ children }: { children: ReactNode }) {
    const [tolerance, setTolerance] = useState<ToleranceConfig>(DEFAULT_TOLERANCE);
    const [loading, setLoading] = useState(true);

    const loadTolerance = async () => {
        try {
            const { data, error } = await supabase
                .from('tolerance_settings')
                .select('*')
                .eq('is_active', true)
                .single();

            if (error) {
                console.warn('Using default tolerance:', error);
                setTolerance(DEFAULT_TOLERANCE);
                return;
            }

            if (data) {
                setTolerance({
                    gapExcellentMax: data.gap_excellent_max,
                    gapGoodMax: data.gap_good_max,
                    gapWarningMax: data.gap_warning_max,
                    feedOptimalMin: data.feed_optimal_min,
                    feedOptimalMax: data.feed_optimal_max,
                    feedAcceptableMin: data.feed_acceptable_min,
                    feedAcceptableMax: data.feed_acceptable_max,
                    scoreExcellentMin: data.score_excellent_min,
                    scoreGoodMin: data.score_good_min,
                    scoreFairMin: data.score_fair_min
                });
            }
        } catch (error) {
            console.error('Error loading tolerance:', error);
            setTolerance(DEFAULT_TOLERANCE);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTolerance();
    }, []);

    const refreshTolerance = async () => {
        setLoading(true);
        await loadTolerance();
    };

    return (
        <ToleranceContext.Provider value={{ tolerance, loading, refreshTolerance }}>
            {children}
        </ToleranceContext.Provider>
    );
}

export function useTolerance() {
    const context = useContext(ToleranceContext);
    if (context === undefined) {
        throw new Error('useTolerance must be used within a ToleranceProvider');
    }
    return context;
}
