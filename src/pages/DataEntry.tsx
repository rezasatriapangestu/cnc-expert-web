import { useState } from 'react';
import NCSheetList from './NCSheetList';
import NCSheetForm from './NCSheetForm';

export default function DataEntry() {
    const [view, setView] = useState<'list' | 'form'>('list');
    const [editId, setEditId] = useState<string | null>(null);

    const handleCreate = () => {
        setEditId(null);
        setView('form');
    };

    const handleEdit = (id: string) => {
        setEditId(id);
        setView('form');
    };

    const handleBack = () => {
        setEditId(null);
        setView('list');
    };

    return view === 'list'
        ? <NCSheetList onCreate={handleCreate} onEdit={handleEdit} />
        : <NCSheetForm onBack={handleBack} editId={editId} />;
}
