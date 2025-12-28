import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Save, Upload, ArrowLeft, Brain } from 'lucide-react';
import { cn } from '../lib/utils';
import { calculatePerformance, getPerformanceLabel } from '../lib/fuzzy';
import { supabase } from '../lib/supabase';
import { parseExcel } from '../lib/excel';
import { learnFromSheet, learnMachine } from '../lib/expert';
import { TimeInput } from '../components/TimeInput';
import { SummaryCards } from '../components/SummaryCards';
import { showSuccess, showError } from '../lib/swal';

export interface RowData {
    id: string;
    programNo: string;
    programName: string;
    planTime: string; // HH:MM:SS
    actualTime: string; // HH:MM:SS
    feedRate: number | ''; // Percentage Override (Input)
    gapRate: number | null;
    gapTime: string | null; // HH:MM:SS
    problemCategory: string; // Storing Name for history
    problemDesc: string;
    remark: string;

    // Enhanced Data Fields (Hidden or Read-only in main grid, but stored)
    toolCategory?: string;
    toolMethod?: string;
    toolStock?: number;
    toolG54?: string;
    toolD1?: string;
    toolH1?: string;
    toolNumber?: string;
    toolType?: string;
    toolDia?: number;
    toolRC?: string;
    toolLmin?: number;
    cuttingDepth?: number;
    cuttingStep?: number;
    rpm?: number;
    feedValue?: number; // Actual Feed from Excel (mm/min)
}

interface NCSheetFormProps {
    onBack: () => void;
    editId?: string | null;
}

export default function NCSheetForm({ onBack, editId }: NCSheetFormProps) {
    const navigate = useNavigate();
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [status, setStatus] = useState<'Planned' | 'Ongoing' | 'Finished'>('Planned');
    const [machine, setMachine] = useState('');
    const [documentNumber, setDocumentNumber] = useState('Auto-generated');
    const [machineList, setMachineList] = useState<{ code: string, name: string }[]>([]);
    const [performance, setPerformance] = useState<{ score: number, label: string, color: string } | null>(null);

    // Expert System State
    const [isSaving, setIsSaving] = useState(false);

    // Dynamic Masters
    const [problemCategories, setProblemCategories] = useState<{ id: string, name: string }[]>([]);
    const [masterProblems, setMasterProblems] = useState<{ id: string, category_id: string, description: string }[]>([]);

    const [rows, setRows] = useState<RowData[]>([
        { id: '1', programNo: '', programName: '', planTime: '', actualTime: '', feedRate: 100, gapRate: null, gapTime: null, problemCategory: '', problemDesc: '', remark: '' }
    ]);

    // Helper: Time HH:MM:SS to Seconds
    const timeToSeconds = (t: string) => {
        const parts = t.split(':').map(Number);
        if (parts.length !== 3) return 0;
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    };

    // Helper: Seconds to HH:MM:SS
    const secondsToTime = (s: number) => {
        const absS = Math.abs(s);
        const h = Math.floor(absS / 3600).toString().padStart(2, '0');
        const m = Math.floor((absS % 3600) / 60).toString().padStart(2, '0');
        const sc = (absS % 60).toString().padStart(2, '0');
        return (s < 0 ? '-' : '') + `${h}:${m}:${sc} `;
    };

    // DataTable-like features
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortColumn, setSortColumn] = useState<keyof RowData | null>('programNo');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

    // Load Master Data (Machines, Categories, Problems)
    useEffect(() => {
        const loadMasters = async () => {
            const { data: mn } = await supabase.from('machines').select('code, name').order('code');
            if (mn) setMachineList(mn);

            const { data: cats } = await supabase.from('problem_categories').select('id, name').order('name');
            if (cats) setProblemCategories(cats);

            const { data: probs } = await supabase.from('master_problems').select('id, category_id, description');
            if (probs) setMasterProblems(probs);
        };
        loadMasters();
    }, []);

    // Fetch preview document number for new entries
    useEffect(() => {
        const fetchPreviewDocNumber = async () => {
            if (!editId) {
                try {
                    const { data, error } = await supabase.rpc('generate_document_number');
                    if (!error && data) {
                        setDocumentNumber(data);
                    }
                } catch (err) {
                    console.error('Error fetching preview doc number:', err);
                }
            }
        };
        fetchPreviewDocNumber();
    }, [editId]);

    // Calculation Logic
    // Calculate Global Performance whenever rows change
    useEffect(() => {
        const validRows = rows.filter(r => r.gapRate !== null && r.feedRate !== '');
        if (validRows.length > 0) {
            const totalScore = validRows.reduce((acc, row) => {
                const feed = row.feedRate === '' ? 100 : Number(row.feedRate);
                const gap = row.gapRate || 0;
                return acc + calculatePerformance(gap, feed);
            }, 0);
            const avgScore = totalScore / validRows.length;
            const labelInfo = getPerformanceLabel(avgScore);
            setPerformance({ score: avgScore, label: labelInfo.label, color: labelInfo.color });
        } else {
            setPerformance(null);
        }
    }, [rows]);

    const calculateRow = (row: RowData): RowData => {
        // Ensure times are clean strings
        const pTime = (row.planTime || '').trim();
        const aTime = (row.actualTime || '').trim();

        // Check if both times look like valid HH:MM:SS format (contains 2 colons)
        // and have enough length to be meaningful (e.g. at least 7 chars like 1:00:00)
        if (pTime.includes(':') && aTime.includes(':') &&
            pTime.split(':').length === 3 && aTime.split(':').length === 3) {

            const pSec = timeToSeconds(pTime);
            const aSec = timeToSeconds(aTime);

            // Only calculate if Plan Time is valid (> 0) to avoid division by zero
            // We allow Actual Time to be 0
            if (pSec > 0) {
                const diff = aSec - pSec;
                const rate = (diff / pSec) * 100;
                return { ...row, gapRate: rate, gapTime: secondsToTime(diff) };
            }
        }

        // Return with cleared gap if calculation not possible
        return { ...row, gapRate: null, gapTime: null };
    };

    const handleRowChange = (id: string, field: keyof RowData, value: string | number) => {
        setRows(prev => prev.map(r => {
            if (r.id === id) {
                const updated = { ...r, [field]: value };
                // Recalculate if time changes
                if (field === 'planTime' || field === 'actualTime') {
                    return calculateRow(updated);
                }
                return updated;
            }
            return r;
        }));
    };

    const addRow = () => {
        setRows([...rows, {
            id: Date.now().toString(),
            programNo: '', programName: '', planTime: '', actualTime: '',
            feedRate: 100, gapRate: null, gapTime: null,
            problemCategory: '', problemDesc: '', remark: ''
        }]);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            try {
                const result = await parseExcel(e.target.files[0]);

                if (result.machine) {
                    // Check if machine needs to be added to master
                    const normalizedMachine = result.machine.trim();
                    const existing = machineList.find(m => m.code === normalizedMachine);

                    if (!existing) {
                        try {
                            const { error: insertError } = await supabase
                                .from('machines')
                                .insert([{ code: normalizedMachine, name: normalizedMachine }]); // Use code as name for now

                            if (!insertError) {
                                // Update local list immediately so the dropdown works
                                setMachineList(prev => [...prev, { code: normalizedMachine, name: normalizedMachine }]
                                    .sort((a, b) => a.code.localeCompare(b.code)));
                                showSuccess('New Machine Added', `Machine "${normalizedMachine}" has been added to master data.`);
                            } else {
                                console.error('Failed to auto-add machine:', insertError);
                            }
                        } catch (err) {
                            console.error('Error adding machine:', err);
                        }
                    }
                    setMachine(normalizedMachine);
                }

                if (result.date) setDate(result.date);

                const newRows = result.rows.map((r, i) => {
                    let pTime = r.planTime;
                    // Ensure time format HH:MM:SS
                    if (typeof pTime === 'number') {
                        const totalSeconds = Math.round(pTime * 86400);
                        const h = Math.floor(totalSeconds / 3600);
                        const m = Math.floor((totalSeconds % 3600) / 60);
                        const s = totalSeconds % 60;
                        pTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} `;
                    } else if (typeof pTime === 'string' && !pTime.includes(':')) {
                        // Fallback for weird strings
                        pTime = '00:00:00';
                    }

                    return {
                        id: Date.now().toString() + i,
                        programNo: String(r.programNo),
                        programName: String(r.programName || ''),
                        planTime: String(pTime || '00:00:00'),
                        actualTime: '',
                        feedRate: 100, // Default override to 100%
                        gapRate: null,
                        gapTime: null,
                        problemCategory: '',
                        problemDesc: '',
                        remark: '',

                        // Enhanced Fields Mapped
                        toolCategory: r.toolCategory,
                        toolMethod: r.toolMethod,
                        toolStock: r.toolStock,
                        toolG54: r.toolG54,
                        toolD1: r.toolD1,
                        toolH1: r.toolH1,
                        toolNumber: r.toolNumber,
                        toolType: r.toolType,
                        toolDia: r.toolDia,
                        toolRC: r.toolRC,
                        toolLmin: r.toolLmin,
                        cuttingDepth: r.cuttingDepth,
                        cuttingStep: r.cuttingStep,
                        rpm: r.rpm,
                        feedValue: r.feedValue // From Excel (mm/min)
                    };
                });

                if (newRows.length > 0) {
                    setRows(newRows);
                    showSuccess(`Imported ${newRows.length} rows`);
                }

            } catch (err) {
                console.error(err);
                showError('Failed to parse Excel file.');
            }
        }
    };

    // Navigate to Expert Analysis Detail page
    const handleExpertAnalysis = () => {
        if (!editId) {
            showError('Save Required', 'Please save the sheet first before running expert analysis');
            return;
        }
        navigate(`/expert-analysis/${editId}`);
    };

    // Load Data for Edit
    useEffect(() => {
        if (editId) {
            loadExistingData(editId);
        }
    }, [editId]);

    const loadExistingData = async (id: string) => {
        try {
            // Fetch Header
            const { data: header, error: headerError } = await supabase
                .from('nc_headers')
                .select('*')
                .eq('id', id)
                .single();

            if (headerError) throw headerError;
            if (header) {
                setDate(header.date);
                setMachine(header.machine_code);
                setStatus(header.status || 'Planned');
                setDocumentNumber(header.document_number || 'N/A');
                // Could load expert analysis too if stored
            }

            // Fetch Details
            const { data: details, error: detailsError } = await supabase
                .from('nc_details')
                .select('*')
                .eq('header_id', id)
                .order('program_number', { ascending: true });

            if (detailsError) throw detailsError;
            if (details) {
                const loadedRows = details.map((d: any) => {
                    const planTime = secondsToTime(d.plan_time);
                    const actualTime = d.actual_time ? secondsToTime(d.actual_time) : '';

                    // Calculate gapRate and gapTime instead of using stored values
                    let gapRate: number | null = null;
                    let gapTime: string | null = null;

                    if (d.actual_time && d.plan_time && d.plan_time > 0) {
                        const diff = d.actual_time - d.plan_time;
                        gapRate = (diff / d.plan_time) * 100;
                        gapTime = secondsToTime(diff);
                    }

                    return {
                        id: d.id,
                        programNo: d.program_number,
                        programName: d.program_name,
                        planTime,
                        actualTime,
                        feedRate: d.feed_rate !== null ? d.feed_rate : '', // Keep empty if null
                        gapRate,
                        gapTime,
                        problemCategory: d.problem_category || '',
                        problemDesc: d.problem_description || '',
                        remark: d.remark || '',

                        // Enhanced Fields Loaded
                        toolCategory: d.tool_category,
                        toolMethod: d.tool_method,
                        toolStock: d.tool_stock,
                        toolG54: d.tool_g54,
                        toolD1: d.tool_d1,
                        toolH1: d.tool_h1,
                        toolNumber: d.tool_number,
                        toolType: d.tool_type,
                        toolDia: d.tool_dia,
                        toolRC: d.tool_rc,
                        toolLmin: d.tool_lmin,
                        cuttingDepth: d.cutting_depth,
                        cuttingStep: d.cutting_step,
                        rpm: d.rpm,
                        feedValue: d.feed_value
                    };
                });
                // Need to sort by d.id or insertion order if index not preserved
                // supabase returns in PK order usually.
                setRows(loadedRows);
            }

        } catch (err) {
            console.error('Error loading data:', err);
            showError('Failed to load sheet data.');
        }
    };

    const handleSave = async () => {
        // Validate
        if (!machine) {
            showError('Missing Info', 'Please select a machine');
            return;
        }

        try {
            setIsSaving(true);
            // 1. Upsert Header
            const headerData = {
                date,
                machine_code: machine,
                status,
                performance_score: performance?.score || 0,
                // document_number auto-generated by DB trigger/default if null but we want to display it
            };

            let savedHeaderId = editId;

            if (editId) {
                const { error } = await supabase.from('nc_headers').update(headerData).eq('id', editId);
                if (error) throw error;
            } else {
                const { data, error } = await supabase.from('nc_headers').insert([headerData]).select().single();
                if (error) throw error;
                savedHeaderId = data.id;
            }

            if (savedHeaderId) {
                // 2. Delete existing details (simplest update strategy)
                if (editId) {
                    await supabase.from('nc_details').delete().eq('header_id', savedHeaderId);
                }

                // 3. Insert Details with Enhanced Fields
                const detailsToInsert = rows.map(r => ({
                    header_id: savedHeaderId,
                    program_number: r.programNo,
                    program_name: r.programName,
                    plan_time: timeToSeconds(r.planTime),
                    actual_time: r.actualTime ? timeToSeconds(r.actualTime) : 0,
                    feed_rate: r.feedRate === '' ? null : Number(r.feedRate),
                    gap_rate: r.gapRate,
                    // gap_time removed
                    problem_category: r.problemCategory,
                    problem_description: r.problemDesc,
                    remark: r.remark,

                    // Enhanced Fields Mapping
                    tool_category: r.toolCategory || null,
                    tool_method: r.toolMethod || null,
                    tool_stock: r.toolStock || null,
                    tool_g54: r.toolG54 || null,
                    tool_d1: r.toolD1 || null,
                    tool_h1: r.toolH1 || null,
                    tool_number: r.toolNumber || null,
                    tool_type: r.toolType || null,
                    tool_dia: r.toolDia || null,
                    tool_rc: r.toolRC || null,
                    tool_lmin: r.toolLmin || null,
                    cutting_depth: r.cuttingDepth || null,
                    cutting_step: r.cuttingStep || null,
                    rpm: r.rpm || null,
                    feed_value: r.feedValue || null
                }));

                try {
                    const { error: batchError } = await supabase.from('nc_details').insert(detailsToInsert);
                    if (batchError) throw batchError;
                } catch (err: any) {
                    if (err.code === '42703' || err.status === 400) {
                        console.warn('Enhanced save failed, saving basic fields only.');
                        const basicDetails = detailsToInsert.map(d => ({
                            header_id: d.header_id,
                            program_number: d.program_number,
                            program_name: d.program_name,
                            plan_time: d.plan_time,
                            actual_time: d.actual_time,
                            feed_rate: d.feed_rate,
                            gap_rate: d.gap_rate,
                            problem_category: d.problem_category,
                            problem_description: d.problem_description,
                            remark: d.remark
                        }));
                        const { error: retryError } = await supabase.from('nc_details').insert(basicDetails);
                        if (retryError) throw retryError;
                        showError('Database Update Required', 'Saved basic data only. Enhanced columns missing.');
                    } else {
                        throw err;
                    }
                }

                // 4. Trigger Learning
                const learningData = rows.map(r => ({
                    programName: r.programName,
                    planTime: timeToSeconds(r.planTime),
                    actualTime: timeToSeconds(r.actualTime)
                }));

                await learnFromSheet(learningData);
                await learnMachine(machine);
                console.log('✅ Expert System Learning Complete');

                await showSuccess('Saved Successfully!', 'Data has been recorded.');
                onBack(); // Go back to list
            }

        } catch (e) {
            console.error(e);
            showError('Error Saving', (e as any).message);
        } finally { setIsSaving(false); }
    };

    // DataTable filtering, sorting, pagination
    const handleSort = (column: keyof RowData) => {
        if (sortColumn === column) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortColumn(column);
            setSortDirection('asc');
        }
    };

    const filteredRows = rows.filter(row => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            row.programNo.toLowerCase().includes(query) ||
            row.programName.toLowerCase().includes(query) ||
            row.problemCategory.toLowerCase().includes(query) ||
            row.problemDesc.toLowerCase().includes(query) ||
            row.remark.toLowerCase().includes(query)
        );
    });

    const sortedRows = [...filteredRows].sort((a, b) => {
        if (!sortColumn) return 0;
        const aVal = a[sortColumn];
        const bVal = b[sortColumn];

        if (aVal === null || aVal === undefined || aVal === '') return 1;
        if (bVal === null || bVal === undefined || bVal === '') return -1;

        // Special handling for programNo - try numeric sort first
        if (sortColumn === 'programNo') {
            const aNum = parseInt(String(aVal));
            const bNum = parseInt(String(bVal));
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
            }
        }

        if (typeof aVal === 'string' && typeof bVal === 'string') {
            return sortDirection === 'asc'
                ? aVal.localeCompare(bVal, undefined, { numeric: true })
                : bVal.localeCompare(aVal, undefined, { numeric: true });
        }

        if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
        }

        return 0;
    });

    const totalPages = Math.ceil(sortedRows.length / pageSize);
    const paginatedRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);

    // Reset to page 1 when search or pageSize changes
    useEffect(() => {
        setPage(1);
    }, [searchQuery, pageSize]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <ArrowLeft size={20} className="text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
                        {editId ? 'Edit Sheet Entry' : 'New Sheet Entry'}
                    </h1>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleExpertAnalysis}
                        disabled={!editId}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium shadow-sm transition-all focus:ring-2 focus:ring-purple-500 focus:ring-offset-1 disabled:opacity-50"
                        title={!editId ? 'Save the sheet first to enable expert analysis' : 'View expert analysis'}
                    >
                        <Brain size={18} /> Expert Analisis
                    </button>

                    <div className="relative">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={handleFileUpload}
                        />
                        <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium shadow-sm transition-all">
                            <Upload size={18} /> Import Excel
                        </button>
                    </div>
                    <button onClick={handleSave} disabled={isSaving}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-all focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                    >{isSaving ? 'Saving...' : <><Save size={18} /> Save Sheet</>}</button>
                </div>
            </div>

            {/* Header Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4">
                    <h3 className="font-semibold text-gray-700">Sheet Information</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-500 mb-1">
                                Document Number {!editId && <span className="text-xs text-blue-500">(Preview)</span>}
                            </label>
                            <input
                                type="text"
                                value={documentNumber}
                                disabled
                                className="w-full p-2.5 bg-gray-100 border border-gray-200 rounded-lg text-gray-600 font-mono font-semibold cursor-not-allowed"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Date</label>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Machine</label>
                            <div className="relative">
                                <select
                                    value={machine}
                                    onChange={(e) => setMachine(e.target.value)}
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none transition-all"
                                >
                                    <option value="">Select Machine...</option>
                                    {machineList.map(m => (
                                        <option key={m.code} value={m.code}>{m.code} - {m.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-500 mb-1">Status</label>
                            <div className="flex gap-4 p-1 bg-gray-50 rounded-lg border border-gray-200">
                                {['Planned', 'Ongoing', 'Finished'].map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => setStatus(s as any)}
                                        className={cn(
                                            "flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all",
                                            status === s
                                                ? "bg-white text-blue-600 shadow-sm border border-gray-100"
                                                : "text-gray-500 hover:text-gray-700"
                                        )}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Summary Cards - Detailed Sheet Overview */}
                <SummaryCards
                    rows={rows}
                    performance={performance}
                    timeToSeconds={timeToSeconds}
                    secondsToTime={secondsToTime}
                />
            </div>



            {/* Programs Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center gap-4">
                        <h3 className="font-semibold text-gray-700">Program Details</h3>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-8 pr-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500 w-64 transition-all"
                            />
                            <svg className="w-4 h-4 text-gray-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                        </div>
                    </div>
                    <button
                        onClick={addRow}
                        className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 font-medium transition-colors text-sm"
                    >
                        <Plus size={16} /> Add Row
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left table-fixed">
                        <thead className="bg-gray-50 text-gray-500 font-medium">
                            <tr>
                                <th className="px-3 py-3 text-center" style={{ width: '50px' }}>#</th>
                                <th className="px-3 py-3 cursor-pointer hover:bg-gray-100 select-none" style={{ width: '100px' }} onClick={() => handleSort('programNo')}>
                                    <div className="flex items-center gap-1">
                                        <span>Program No</span>
                                        {sortColumn === 'programNo' && (
                                            <span className="text-blue-600">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                                        )}
                                    </div>
                                </th>
                                <th className="px-3 py-3 cursor-pointer hover:bg-gray-100 select-none" style={{ width: '20%' }} onClick={() => handleSort('programName')}>
                                    <div className="flex items-center gap-1">
                                        <span>Program Name</span>
                                        {sortColumn === 'programName' && (
                                            <span className="text-blue-600">{sortDirection === 'asc' ? '↑' : '↓'}</span>
                                        )}
                                    </div>
                                </th>
                                <th className="px-3 py-3" style={{ width: '180px' }}>Plan / Actual</th>
                                <th className="px-3 py-3 text-center" style={{ width: '80px' }}>Feed</th>
                                <th className="px-3 py-3 text-center" style={{ width: '100px' }}>Gap</th>
                                <th className="px-3 py-3" style={{ width: '15%' }}>Problem</th>
                                <th className="px-3 py-3" style={{ width: '12%' }}>Remark</th>
                                <th className="px-3 py-3" style={{ width: '40px' }}></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {paginatedRows.map((row, index) => (
                                <tr key={row.id} className="hover:bg-gray-50/50 transition-colors group">
                                    {/* Row Number */}
                                    <td className="px-3 py-2.5 text-center align-middle">
                                        <span className="text-gray-400 font-mono text-xs">
                                            {(page - 1) * pageSize + index + 1}
                                        </span>
                                    </td>

                                    {/* Program No */}
                                    <td className="px-3 py-2.5 align-middle">
                                        <input
                                            type="text"
                                            value={row.programNo}
                                            onChange={(e) => handleRowChange(row.id, 'programNo', e.target.value)}
                                            className="w-24 bg-transparent border-none focus:ring-0 p-0 font-mono text-sm text-blue-600 placeholder-gray-300"
                                            placeholder="XXXX"
                                        />
                                    </td>


                                    {/* Program Name */}
                                    <td className="px-3 py-2.5 align-middle">
                                        <input
                                            type="text"
                                            value={row.programName}
                                            onChange={(e) => handleRowChange(row.id, 'programName', e.target.value)}
                                            className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm placeholder-gray-300 truncate"
                                            placeholder="Program Description"
                                        />
                                    </td>


                                    {/* Plan/Actual Time */}
                                    <td className="px-3 py-2.5 align-middle">
                                        <div className="space-y-1.5">
                                            <TimeInput
                                                value={row.planTime}
                                                onChange={(val) => handleRowChange(row.id, 'planTime', val)}
                                                placeholder="Plan"
                                            />
                                            <TimeInput
                                                value={row.actualTime}
                                                onChange={(val) => handleRowChange(row.id, 'actualTime', val)}
                                                className={cn(
                                                    row.actualTime ? "text-gray-900" : "text-gray-400"
                                                )}
                                                placeholder="Actual"
                                            />
                                        </div>
                                    </td>



                                    {/* Feed Override */}
                                    <td className="px-3 py-2.5 align-middle text-center">
                                        <input
                                            type="number"
                                            value={row.feedRate}
                                            onChange={(e) => handleRowChange(row.id, 'feedRate', e.target.value)}
                                            className="w-16 text-center text-sm bg-gray-50 border border-gray-200 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                                            placeholder="%"
                                        />
                                    </td>

                                    {/* Gap Rate */}
                                    <td className="px-3 py-2.5 align-middle text-center">
                                        {row.gapRate !== null && (
                                            <div className="inline-flex flex-col items-center gap-0.5">
                                                <span className={cn(
                                                    "font-semibold px-2 py-0.5 rounded text-xs whitespace-nowrap",
                                                    row.gapRate > 10 ? "bg-red-100 text-red-600" :
                                                        row.gapRate < -10 ? "bg-green-100 text-green-600" :
                                                            "bg-gray-100 text-gray-600"
                                                )}>
                                                    {row.gapRate > 0 ? '+' : ''}{row.gapRate.toFixed(1)}%
                                                </span>
                                                <span className="text-xs text-gray-400 font-mono">{row.gapTime}</span>
                                            </div>
                                        )}
                                    </td>

                                    {/* Problem */}
                                    <td className="px-3 py-2.5 align-middle">
                                        <div className="space-y-1.5">
                                            <select
                                                value={row.problemCategory}
                                                onChange={(e) => {
                                                    handleRowChange(row.id, 'problemCategory', e.target.value);
                                                    handleRowChange(row.id, 'problemDesc', '');
                                                }}
                                                className="w-full text-xs px-2 py-1.5 bg-white border border-gray-200 rounded focus:border-blue-500 transition-colors"
                                            >
                                                <option value="">No Problem</option>
                                                {problemCategories.map(c => (
                                                    <option key={c.id} value={c.name}>{c.name}</option>
                                                ))}
                                            </select>

                                            {row.problemCategory && (
                                                <select
                                                    value={row.problemDesc}
                                                    onChange={(e) => handleRowChange(row.id, 'problemDesc', e.target.value)}
                                                    className="w-full text-xs px-2 py-1.5 bg-white border border-gray-200 rounded focus:border-blue-500 transition-colors"
                                                >
                                                    <option value="">Select Description...</option>
                                                    {masterProblems
                                                        .filter(p => {
                                                            const cat = problemCategories.find(c => c.name === row.problemCategory);
                                                            return cat && p.category_id === cat.id;
                                                        })
                                                        .map(p => (
                                                            <option key={p.id} value={p.description}>{p.description}</option>
                                                        ))
                                                    }
                                                </select>
                                            )}
                                        </div>
                                    </td>

                                    {/* Remark */}
                                    <td className="px-3 py-2.5 align-middle">
                                        <textarea
                                            value={row.remark}
                                            onChange={(e) => handleRowChange(row.id, 'remark', e.target.value)}
                                            className="w-full text-xs px-2 py-1.5 bg-gray-50 border border-gray-200 rounded focus:border-blue-500 resize-none placeholder-gray-300"
                                            placeholder="Remark..."
                                            rows={2}
                                        />
                                    </td>

                                    {/* Delete Button */}
                                    <td className="px-3 py-2.5 align-middle text-right">
                                        <button
                                            onClick={() => {
                                                if (confirm('Delete this row?')) {
                                                    setRows(rows.filter(r => r.id !== row.id));
                                                }
                                            }}
                                            className="text-gray-300 hover:text-red-500 transition-colors p-1 opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div >

                {/* Pagination */}
                <div className="p-4 border-t border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">Rows per page:</span>
                            <select
                                value={pageSize}
                                onChange={(e) => setPageSize(Number(e.target.value))}
                                className="text-sm bg-white border border-gray-200 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                            >
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                        </div>
                        <div className="text-sm text-gray-600">
                            Showing <span className="font-semibold">{paginatedRows.length > 0 ? (page - 1) * pageSize + 1 : 0}</span> to <span className="font-semibold">{Math.min(page * pageSize, sortedRows.length)}</span> of <span className="font-semibold">{sortedRows.length}</span> {sortedRows.length !== rows.length && `(filtered from ${rows.length})`}
                        </div>
                    </div>
                    {
                        totalPages > 1 && (
                            <div className="flex items-center gap-3">
                                <div className="text-xs text-gray-500">
                                    Page {page} of {totalPages}
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                        className="px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                        disabled={page >= totalPages}
                                        className="px-3 py-1.5 text-sm bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )
                    }
                </div >

                {
                    rows.length === 0 && (
                        <div className="p-8 text-center text-gray-400 text-sm">No details yet. Click "Add Row" to start.</div>
                    )
                }
            </div >
        </div >
    );
}




