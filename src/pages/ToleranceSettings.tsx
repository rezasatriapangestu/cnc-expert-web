import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Save, RotateCcw, Info } from 'lucide-react';
import Swal from 'sweetalert2';
import { DEFAULT_TOLERANCE } from '../lib/fuzzy';
import type { ToleranceConfig } from '../lib/fuzzy';

export default function ToleranceSettings() {
    const [tolerance, setTolerance] = useState<ToleranceConfig>(DEFAULT_TOLERANCE);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settingId, setSettingId] = useState<string | null>(null);

    useEffect(() => {
        loadTolerance();
    }, []);

    const loadTolerance = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('tolerance_settings')
                .select('*')
                .eq('is_active', true)
                .single();

            if (error) throw error;

            if (data) {
                setSettingId(data.id);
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
            Swal.fire('Error', 'Failed to load tolerance settings', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        // Validation
        if (tolerance.gapExcellentMax >= tolerance.gapGoodMax) {
            Swal.fire('Validation Error', 'Gap Excellent Max must be less than Gap Good Max', 'error');
            return;
        }
        if (tolerance.gapGoodMax >= tolerance.gapWarningMax) {
            Swal.fire('Validation Error', 'Gap Good Max must be less than Gap Warning Max', 'error');
            return;
        }
        if (tolerance.feedOptimalMin >= tolerance.feedOptimalMax) {
            Swal.fire('Validation Error', 'Feed Optimal Min must be less than Feed Optimal Max', 'error');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                gap_excellent_max: tolerance.gapExcellentMax,
                gap_good_max: tolerance.gapGoodMax,
                gap_warning_max: tolerance.gapWarningMax,
                feed_optimal_min: tolerance.feedOptimalMin,
                feed_optimal_max: tolerance.feedOptimalMax,
                feed_acceptable_min: tolerance.feedAcceptableMin,
                feed_acceptable_max: tolerance.feedAcceptableMax,
                score_excellent_min: tolerance.scoreExcellentMin,
                score_good_min: tolerance.scoreGoodMin,
                score_fair_min: tolerance.scoreFairMin,
                updated_at: new Date().toISOString()
            };

            if (settingId) {
                const { error } = await supabase
                    .from('tolerance_settings')
                    .update(payload)
                    .eq('id', settingId);

                if (error) throw error;
            } else {
                const { data, error } = await supabase
                    .from('tolerance_settings')
                    .insert({ ...payload, name: 'Default Tolerance' })
                    .select()
                    .single();

                if (error) throw error;
                setSettingId(data.id);
            }

            Swal.fire('Success', 'Tolerance settings saved successfully', 'success');
        } catch (error) {
            console.error('Error saving tolerance:', error);
            Swal.fire('Error', 'Failed to save tolerance settings', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        Swal.fire({
            title: 'Reset to Default?',
            text: 'This will reset all tolerance values to factory defaults',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3b82f6',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Yes, reset'
        }).then((result) => {
            if (result.isConfirmed) {
                setTolerance(DEFAULT_TOLERANCE);
                Swal.fire('Reset', 'Tolerance values reset to defaults', 'success');
            }
        });
    };

    if (loading) {
        return <div className="text-center py-12 text-gray-400">Loading tolerance settings...</div>;
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        Tolerance Settings
                    </h1>
                    <p className="text-gray-500 text-sm">Configure fuzzy logic tolerance parameters</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleReset}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
                    >
                        <RotateCcw size={18} />
                        Reset to Default
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={18} />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </div>

            {/* Info Alert */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
                <Info size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800">
                    <p className="font-semibold mb-1">About Tolerance Settings</p>
                    <p>These settings control the fuzzy logic membership functions used to evaluate CNC performance. Adjust these values based on your production standards and quality requirements.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Gap Rate Tolerances */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-1 h-6 bg-blue-500 rounded"></div>
                        Gap Rate Tolerances (%)
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Excellent Max (0 to this value)
                            </label>
                            <input
                                type="number"
                                value={tolerance.gapExcellentMax}
                                onChange={(e) => setTolerance({ ...tolerance, gapExcellentMax: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                step="0.1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 5% - Deviation within this range is excellent</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Good Max (Excellent to this value)
                            </label>
                            <input
                                type="number"
                                value={tolerance.gapGoodMax}
                                onChange={(e) => setTolerance({ ...tolerance, gapGoodMax: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                step="0.1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 10% - Acceptable deviation range</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Warning Max (Good to this value)
                            </label>
                            <input
                                type="number"
                                value={tolerance.gapWarningMax}
                                onChange={(e) => setTolerance({ ...tolerance, gapWarningMax: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                step="0.1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 25% - Warning threshold, above this is critical</p>
                        </div>

                        {/* Visual Indicator */}
                        <div className="bg-gray-50 p-3 rounded-lg">
                            <p className="text-xs font-medium text-gray-600 mb-2">Current Ranges:</p>
                            <div className="space-y-1 text-xs">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-green-500 rounded"></div>
                                    <span>Excellent: 0% - {tolerance.gapExcellentMax}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-blue-500 rounded"></div>
                                    <span>Good: {tolerance.gapExcellentMax}% - {tolerance.gapGoodMax}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                                    <span>Warning: {tolerance.gapGoodMax}% - {tolerance.gapWarningMax}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-red-500 rounded"></div>
                                    <span>Critical: &gt; {tolerance.gapWarningMax}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Feed Rate Tolerances */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-1 h-6 bg-green-500 rounded"></div>
                        Feed Rate Tolerances (%)
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Optimal Min
                            </label>
                            <input
                                type="number"
                                value={tolerance.feedOptimalMin}
                                onChange={(e) => setTolerance({ ...tolerance, feedOptimalMin: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                step="1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 95% - Lower bound of optimal feed rate</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Optimal Max
                            </label>
                            <input
                                type="number"
                                value={tolerance.feedOptimalMax}
                                onChange={(e) => setTolerance({ ...tolerance, feedOptimalMax: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                step="1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 105% - Upper bound of optimal feed rate</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Acceptable Min
                            </label>
                            <input
                                type="number"
                                value={tolerance.feedAcceptableMin}
                                onChange={(e) => setTolerance({ ...tolerance, feedAcceptableMin: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                step="1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 80% - Minimum acceptable feed rate</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Acceptable Max
                            </label>
                            <input
                                type="number"
                                value={tolerance.feedAcceptableMax}
                                onChange={(e) => setTolerance({ ...tolerance, feedAcceptableMax: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                                step="1"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 120% - Maximum acceptable feed rate</p>
                        </div>

                        {/* Visual Indicator */}
                        <div className="bg-gray-50 p-3 rounded-lg">
                            <p className="text-xs font-medium text-gray-600 mb-2">Current Ranges:</p>
                            <div className="space-y-1 text-xs">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-green-500 rounded"></div>
                                    <span>Optimal: {tolerance.feedOptimalMin}% - {tolerance.feedOptimalMax}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-blue-500 rounded"></div>
                                    <span>Acceptable: {tolerance.feedAcceptableMin}% - {tolerance.feedAcceptableMax}%</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 bg-red-500 rounded"></div>
                                    <span>Poor: &lt; {tolerance.feedAcceptableMin}% or &gt; {tolerance.feedAcceptableMax}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Performance Score Thresholds */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 lg:col-span-2">
                    <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <div className="w-1 h-6 bg-purple-500 rounded"></div>
                        Performance Score Thresholds
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Excellent Min (Score)
                            </label>
                            <input
                                type="number"
                                value={tolerance.scoreExcellentMin}
                                onChange={(e) => setTolerance({ ...tolerance, scoreExcellentMin: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                step="1"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 90 - Score ≥ this is Excellent</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Good Min (Score)
                            </label>
                            <input
                                type="number"
                                value={tolerance.scoreGoodMin}
                                onChange={(e) => setTolerance({ ...tolerance, scoreGoodMin: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                step="1"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 75 - Score ≥ this is Good</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Fair Min (Score)
                            </label>
                            <input
                                type="number"
                                value={tolerance.scoreFairMin}
                                onChange={(e) => setTolerance({ ...tolerance, scoreFairMin: parseFloat(e.target.value) })}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                step="1"
                                min="0"
                                max="100"
                            />
                            <p className="text-xs text-gray-500 mt-1">Default: 50 - Score ≥ this is Fair, below is Poor</p>
                        </div>
                    </div>

                    {/* Score Range Visualization */}
                    <div className="mt-4 bg-gray-50 p-4 rounded-lg">
                        <p className="text-xs font-medium text-gray-600 mb-3">Performance Score Classification:</p>
                        <div className="relative h-8 bg-gradient-to-r from-red-500 via-yellow-500 via-blue-500 to-green-500 rounded-lg overflow-hidden">
                            <div className="absolute inset-0 flex items-center justify-between px-2 text-xs font-semibold text-white">
                                <span>0</span>
                                <span className="text-yellow-900">{tolerance.scoreFairMin}</span>
                                <span>{tolerance.scoreGoodMin}</span>
                                <span>{tolerance.scoreExcellentMin}</span>
                                <span>100</span>
                            </div>
                        </div>
                        <div className="flex justify-between mt-2 text-xs">
                            <span className="text-red-600 font-medium">Poor</span>
                            <span className="text-yellow-600 font-medium">Fair</span>
                            <span className="text-blue-600 font-medium">Good</span>
                            <span className="text-green-600 font-medium">Excellent</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
