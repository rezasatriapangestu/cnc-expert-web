import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Trash2, Tag } from 'lucide-react';
import { showConfirm, showSuccess, showError } from '../lib/swal';

interface Category {
    id: string;
    name: string;
}

export default function MasterCategories() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [newName, setNewName] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const { data } = await supabase.from('problem_categories').select('*').order('name');
            if (data) setCategories(data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async () => {
        if (!newName.trim()) return;

        try {
            const { error } = await supabase.from('problem_categories').insert({ name: newName });
            if (error) throw error;
            setNewName('');
            showSuccess('Category Added');
            loadCategories();
        } catch (error) {
            showError('Error', 'Could not add category');
        }
    };

    const handleDelete = async (id: string) => {
        const confirmed = await showConfirm('Delete Category?', 'This will also delete all associated problems.');
        if (!confirmed) return;

        try {
            const { error } = await supabase.from('problem_categories').delete().eq('id', id);
            if (error) throw error;
            showSuccess('Deleted');
            loadCategories();
        } catch (error) {
            showError('Error', 'Could not delete category');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        Problem Categories
                    </h1>
                    <p className="text-gray-500 text-sm">Manage root cause types</p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-3">
                <input
                    type="text"
                    placeholder="New Category Name (e.g. Method)..."
                    className="flex-1 p-2 bg-gray-50 border border-transparent rounded-lg focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                />
                <button
                    onClick={handleAdd}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm"
                >
                    <Plus size={18} /> Add
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <ul className="divide-y divide-gray-100">
                    {categories.map(cat => (
                        <li key={cat.id} className="p-4 flex justify-between items-center hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                    <Tag size={18} />
                                </div>
                                <span className="font-medium text-gray-700">{cat.name}</span>
                            </div>
                            <button
                                onClick={() => handleDelete(cat.id)}
                                className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            >
                                <Trash2 size={18} />
                            </button>
                        </li>
                    ))}
                    {categories.length === 0 && !loading && (
                        <li className="p-8 text-center text-gray-400">No categories found.</li>
                    )}
                </ul>
            </div>
        </div>
    );
}
