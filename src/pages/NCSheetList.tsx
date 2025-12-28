import { useState, useEffect } from 'react';
import { Plus, Eye, Trash2, Monitor, Calendar, Edit } from 'lucide-react';
import { cn } from '../lib/utils';
import { supabase } from '../lib/supabase';
import { showSuccess, showError, showConfirm } from '../lib/swal';
import { DataTable } from '../components/DataTable';
import { SheetSummaryModal } from '../components/SheetSummaryModal';

interface Header {
    id: string;
    document_number: string;
    date: string;
    machine_code: string;
    status: string;
    performance_score: number;
}

interface NCSheetListProps {
    onCreate: () => void;
    onEdit: (id: string) => void;
}

export default function NCSheetList({ onCreate, onEdit }: NCSheetListProps) {
    const [headers, setHeaders] = useState<Header[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedSheetId, setSelectedSheetId] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('nc_headers')
                .select('*')
                .order('date', { ascending: false });

            if (error) throw error;
            if (data) setHeaders(data);
        } catch (error) {
            console.error('Error loading headers:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        const confirmed = await showConfirm('Are you sure?', 'This action cannot be undone.');
        if (!confirmed) return;

        try {
            const { error } = await supabase.from('nc_headers').delete().eq('id', id);
            if (error) throw error;

            showSuccess('Deleted!', 'Record has been removed.');
            loadData();
        } catch (error) {
            showError('Error Deleting', 'Could not delete record.');
        }
    };

    const columns = [
        {
            key: 'document_number',
            header: 'Doc Number',
            sortable: true,
            render: (row: Header) => (
                <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {row.document_number}
                </span>
            )
        },
        {
            key: 'date',
            header: 'Date',
            sortable: true,
            render: (row: Header) => (
                <span className="font-medium text-gray-900">{row.date}</span>
            )
        },
        {
            key: 'machine_code',
            header: 'Machine',
            sortable: true,
            render: (row: Header) => (
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-50 text-blue-600 rounded">
                        <Monitor size={16} />
                    </div>
                    <span className="font-semibold text-gray-700">{row.machine_code}</span>
                </div>
            )
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            width: 'text-center',
            render: (row: Header) => {
                const getStatusStyle = (status: string) => {
                    switch (status) {
                        case 'Planned':
                            return { bg: 'bg-gray-100 text-gray-700', dot: 'bg-gray-500' };
                        case 'Ongoing':
                            return { bg: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' };
                        case 'Finished':
                            return { bg: 'bg-green-100 text-green-700', dot: 'bg-green-500' };
                        default:
                            return { bg: 'bg-gray-100 text-gray-600', dot: 'bg-gray-500' };
                    }
                };
                const style = getStatusStyle(row.status);

                return (
                    <div className="flex justify-center">
                        <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1", style.bg)}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", style.dot)}></span>
                            {row.status}
                        </span>
                    </div>
                );
            }
        },
        {
            key: 'performance_score',
            header: 'Performance',
            sortable: true,
            render: (row: Header) => {
                const getScoreColors = (score: number) => {
                    if (score >= 80) return { bg: 'bg-green-500', text: 'text-green-600' };
                    if (score >= 60) return { bg: 'bg-yellow-500', text: 'text-yellow-600' };
                    return { bg: 'bg-red-500', text: 'text-red-600' };
                };
                const colors = getScoreColors(row.performance_score);

                return (
                    <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className={cn("h-full rounded-full transition-all duration-500", colors.bg)}
                                style={{ width: `${row.performance_score}%` }}
                            />
                        </div>
                        <span className={cn("text-xs font-bold w-8 text-right", colors.text)}>
                            {row.performance_score.toFixed(1)}
                        </span>
                    </div>
                );
            }
        },
        {
            key: 'actions',
            header: 'Action',
            width: 'text-right',
            render: (row: Header) => (
                <div className="flex justify-end gap-1">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSheetId(row.id);
                            setIsModalOpen(true);
                        }}
                        className="text-gray-400 hover:text-blue-600 transition-colors p-2 hover:bg-blue-50 rounded-full"
                        title="View Summary"
                    >
                        <Eye size={18} />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit(row.id);
                        }}
                        className="text-gray-400 hover:text-green-600 transition-colors p-2 hover:bg-green-50 rounded-full"
                        title="Edit"
                    >
                        <Edit size={18} />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(row.id);
                        }}
                        className="text-gray-400 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-full"
                        title="Delete"
                    >
                        <Trash2 size={18} />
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
                        Production Reports
                    </h1>
                    <p className="text-gray-500 text-sm">Manage daily performance records</p>
                </div>
                <button
                    onClick={onCreate}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-all shadow-blue-200"
                >
                    <Plus size={18} /> New Entry
                </button>
            </div>

            {loading ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center text-gray-400">
                    Loading data...
                </div>
            ) : headers.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center flex flex-col items-center gap-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                        <Calendar size={24} />
                    </div>
                    <div className="text-gray-900 font-medium">No records found</div>
                    <div className="text-gray-500 text-sm">Create your first production report to get started</div>
                </div>
            ) : (
                <DataTable
                    data={headers}
                    columns={columns}
                    searchPlaceholder="Search by doc number, machine..."
                    onRowClick={(row) => onEdit(row.id)}
                />
            )}

            {/* Summary Modal */}
            {selectedSheetId && (
                <SheetSummaryModal
                    isOpen={isModalOpen}
                    onClose={() => {
                        setIsModalOpen(false);
                        setSelectedSheetId(null);
                    }}
                    headerId={selectedSheetId}
                />
            )}
        </div>
    );
}
