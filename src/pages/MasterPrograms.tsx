import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Brain, Clock, Trash2 } from 'lucide-react';
import { showConfirm, showSuccess, showError } from '../lib/swal';

interface Program {
    id: string;
    program_name: string;
    default_plan_time: number;
    average_actual_time: number;
    history_count: number;
}

export default function MasterPrograms() {
    const [programs, setPrograms] = useState<Program[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPrograms();
    }, []);

    const fetchPrograms = async () => {
        const { data } = await supabase
            .from('master_programs')
            .select('*')
            .order('program_name');
        if (data) setPrograms(data);
        setLoading(false);
    };

    const formatTime = (seconds: number) => {
        if (!seconds) return '-';
        const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
        const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
        return `${h}:${m}`; // Short format
    };

    const handleDelete = async (id: string) => {
        const confirmed = await showConfirm('Forget learned program?', 'This will remove the learning history.');
        if (!confirmed) return;

        const { error } = await supabase.from('master_programs').delete().eq('id', id);
        if (!error) {
            showSuccess('Program Forgot');
            fetchPrograms();
        } else {
            showError('Error', 'Could not delete program');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Master Programs</h1>
                    <p className="text-gray-500 text-sm">learned from production history</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-purple-600 bg-purple-50 px-3 py-1.5 rounded-full border border-purple-100">
                    <Brain size={16} />
                    <span>Auto-Learning Active</span>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex gap-3">
                    <Search className="text-gray-400" size={18} />
                    <input type="text" placeholder="Search programs..." className="text-sm w-full focus:outline-none" />
                </div>

                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-3">Program Name</th>
                            <th className="px-6 py-3">Learned Avg Time</th>
                            <th className="px-6 py-3">Data Points</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {programs.map(p => (
                            <tr key={p.id} className="hover:bg-gray-50">
                                <td className="px-6 py-3 font-medium text-gray-900">{p.program_name}</td>
                                <td className="px-6 py-3 font-mono text-gray-600">
                                    <div className="flex items-center gap-2">
                                        <Clock size={14} className="text-gray-400" />
                                        {formatTime(p.average_actual_time)}
                                    </div>
                                </td>
                                <td className="px-6 py-3 text-gray-500">{p.history_count} runs</td>
                                <td className="px-6 py-3">
                                    <span className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                                        Active
                                    </span>
                                </td>
                                <td className="px-6 py-3 text-right">
                                    <button onClick={() => handleDelete(p.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors">
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {programs.length === 0 && !loading && (
                            <tr><td colSpan={4} className="text-center py-8 text-gray-400">No programs learned yet.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
