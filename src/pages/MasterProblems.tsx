import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Tag } from 'lucide-react';
import { showConfirm, showSuccess, showError } from '../lib/swal';

interface Category {
    id: string;
    name: string;
}

interface Problem {
    id: string;
    description: string;
    category_id: string;
    problem_categories?: {
        name: string;
    };
}

export default function MasterProblems() {
    const [problems, setProblems] = useState<Problem[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCatId, setSelectedCatId] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            // Fetch Categories
            const { data: catData } = await supabase.from('problem_categories').select('*').order('name');
            if (catData) {
                setCategories(catData);
                if (catData.length > 0 && !selectedCatId) {
                    setSelectedCatId(catData[0].id);
                }
            }

            // Fetch Problems with Category Name
            const { data: probData } = await supabase
                .from('master_problems')
                .select(`
                    id, 
                    description, 
                    category_id,
                    problem_categories ( name )
                `)
                .order('description');

            if (probData) setProblems(probData as any);
        } catch (error) {
            console.error(error);
            showError('Error loading data');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!newDesc || !selectedCatId) {
            showError('Validation Error', 'Description and Category are required');
            return;
        }

        try {
            const { error } = await supabase.from('master_problems').insert({
                category_id: selectedCatId,
                description: newDesc
            });
            if (error) throw error;

            setNewDesc('');
            showSuccess('Problem Added');
            loadData();
        } catch (error) {
            showError('Error', 'Could not add problem');
        }
    };

    const handleDelete = async (id: string) => {
        const confirmed = await showConfirm('Delete this problem?', 'This action cannot be undone.');
        if (!confirmed) return;

        try {
            const { error } = await supabase.from('master_problems').delete().eq('id', id);
            if (error) throw error;
            showSuccess('Deleted');
            loadData();
        } catch (error) {
            showError('Error Deleting');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        Master Problems
                    </h1>
                    <p className="text-gray-500 text-sm">Standardized issue descriptions per category</p>
                </div>
            </div>

            {/* Add New */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-3">
                <select
                    value={selectedCatId}
                    onChange={e => setSelectedCatId(e.target.value)}
                    className="bg-gray-50 border-transparent rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 min-w-[150px]"
                >
                    <option value="" disabled>Select Category</option>
                    {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
                <input
                    type="text"
                    placeholder="Problem description (e.g. Tool Broken)..."
                    className="flex-1 bg-gray-50 border-transparent rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none p-2"
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                />
                <button
                    onClick={handleAdd}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                    <Plus size={18} /> Add
                </button>
            </div>

            {/* Grid of Categories */}
            {loading ? (
                <div className="text-center p-8 text-gray-400">Loading master data...</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categories.map(cat => (
                        <div key={cat.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                            <div className="p-3 bg-gray-50 border-b border-gray-100 font-semibold text-gray-700 flex items-center gap-2">
                                <Tag size={16} className="text-blue-500" /> {cat.name}
                            </div>
                            <ul className="divide-y divide-gray-100 flex-1">
                                {problems.filter(p => p.category_id === cat.id).map(p => (
                                    <li key={p.id} className="p-3 flex justify-between items-center hover:bg-gray-50 group transition-colors">
                                        <span className="text-sm text-gray-700">{p.description}</span>
                                        <button
                                            onClick={() => handleDelete(p.id)}
                                            className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </li>
                                ))}
                                {problems.filter(p => p.category_id === cat.id).length === 0 && (
                                    <li className="p-4 text-center text-xs text-gray-400 italic">No standard problems defined.</li>
                                )}
                            </ul>
                        </div>
                    ))}
                    {categories.length === 0 && (
                        <div className="col-span-full text-center p-8 text-gray-400">
                            No categories found. Please go to <span className="font-bold text-gray-600">Categories</span> menu to add one.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
