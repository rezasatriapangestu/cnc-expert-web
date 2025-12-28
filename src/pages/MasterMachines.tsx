import { useState, useEffect } from 'react';
import { Trash2, Edit2, Database, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { showConfirm, showSuccess, showError } from '../lib/swal';
import { DataTable } from '../components/DataTable';

interface Machine {
    id: string;
    code: string;
    name: string;
    model: string;
}

export default function MasterMachines() {
    const [machines, setMachines] = useState<Machine[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [formData, setFormData] = useState({ code: '', name: '', model: '' });

    useEffect(() => {
        loadMachines();
    }, []);

    const loadMachines = async () => {
        try {
            const { data, error } = await supabase.from('machines').select('*').order('code');
            if (error) throw error;
            if (data) setMachines(data);
        } catch (error) {
            console.error('Error:', error);
            showError('Error Loading Data');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!formData.code || !formData.name) {
            showError('Validation Error', 'Code and Name are required');
            return;
        }

        try {
            if (editingId) {
                const { error } = await supabase.from('machines').update(formData).eq('id', editingId);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('machines').insert(formData);
                if (error) throw error;
            }

            setFormData({ code: '', name: '', model: '' });
            setEditingId(null);
            showSuccess('Saved Successfully');
            loadMachines();
        } catch (error) {
            showError('Error Saving', 'Could not save machine details');
        }
    };

    const handleEdit = (m: Machine) => {
        setEditingId(m.id);
        setFormData({ code: m.code, name: m.name, model: m.model });
    };

    const handleDelete = async (id: string) => {
        const confirmed = await showConfirm('Delete Machine?', 'This cannot be undone.');
        if (!confirmed) return;

        try {
            const { error } = await supabase.from('machines').delete().eq('id', id);
            if (error) throw error;
            showSuccess('Deleted');
            loadMachines();
        } catch (error) {
            showError('Error Deleting', 'Could not delete machine.');
        }
    };

    const columns = [
        {
            key: 'code',
            header: 'Code',
            sortable: true,
            render: (row: Machine) => (
                <span className="font-medium text-gray-900">{row.code}</span>
            )
        },
        {
            key: 'name',
            header: 'Name',
            sortable: true
        },
        {
            key: 'model',
            header: 'Model',
            sortable: true,
            render: (row: Machine) => (
                <span className="text-gray-500">{row.model}</span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            width: 'text-right',
            render: (row: Machine) => (
                <div className="flex justify-end gap-2">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(row);
                        }}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                    >
                        <Edit2 size={16} />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(row.id);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        Master Data
                    </h1>
                    <p className="text-gray-500 text-sm">Manage machines and configurations</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form Card */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
                    <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                        <Database size={18} className="text-blue-500" />
                        {editingId ? 'Edit Machine' : 'Add New Machine'}
                    </h3>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Code</label>
                            <input
                                type="text"
                                placeholder="e.g. MC-01"
                                className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                value={formData.code}
                                onChange={e => setFormData({ ...formData, code: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Name</label>
                            <input
                                type="text"
                                placeholder="e.g. Mazak VCN"
                                className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Model</label>
                            <input
                                type="text"
                                placeholder="e.g. 530C"
                                className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                value={formData.model}
                                onChange={e => setFormData({ ...formData, model: e.target.value })}
                            />
                        </div>

                        <div className="flex gap-2 pt-2">
                            {editingId && (
                                <button
                                    onClick={() => { setEditingId(null); setFormData({ code: '', name: '', model: '' }); }}
                                    className="flex-1 py-2 text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200 font-medium"
                                >
                                    Cancel
                                </button>
                            )}
                            <button
                                onClick={handleSave}
                                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex justify-center items-center gap-2 shadow-sm shadow-blue-200"
                            >
                                <Save size={18} /> Save
                            </button>
                        </div>
                    </div>
                </div>

                {/* List Table */}
                <div className="lg:col-span-2">
                    {loading ? (
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-400">
                            Loading...
                        </div>
                    ) : (
                        <DataTable
                            data={machines}
                            columns={columns}
                            searchPlaceholder="Search machines..."
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
