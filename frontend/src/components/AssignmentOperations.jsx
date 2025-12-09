import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Info, Package } from 'lucide-react';
import { entryService } from '../services/entryService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import DetailsModal from './common/DetailsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function AssignmentOperations() {
    const [entries, setEntries] = useState([]);
    const [depots, setDepots] = useState([]);
    const [assignedDepots, setAssignedDepots] = useState({});
    const [editingRows, setEditingRows] = useState({});
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const { columns: configColumns, setColumns, saveConfig } = useTableConfig('assignment_table', DEFAULT_TABLE_CONFIGS['assignment_table']);

    const fetchData = async () => {
        try {
            const [entriesData, depotsData] = await Promise.all([
                entryService.getAll(),
                depotService.getAll()
            ]);
            // Filter for waiting or assigned
            setEntries(entriesData.filter(e => ['bekleniyor', 'atamasi_yapildi'].includes(e.status)));
            setDepots(depotsData);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleDepotChange = (id, depotId) => {
        setAssignedDepots(prev => ({ ...prev, [id]: depotId }));
    };

    const handleAction = async (action, record) => {
        if (action === 'Depoya Ata') {
            const depotId = assignedDepots[record.id] || record.assigned_depot;
            if (!depotId) return alert('Lütfen bir depo seçin.');

            try {
                await entryService.assignDepot(record.id, depotId);
                alert('Atama başarıyla yapıldı.');
                setEditingRows(prev => ({ ...prev, [record.id]: false }));
                fetchData();
            } catch (error) {
                console.error("Assignment error:", error);
                alert("Atama sırasında hata oluştu.");
            }
        } else if (action === 'Güncelle') {
            setEditingRows(prev => ({ ...prev, [record.id]: true }));
            // Pre-select the current depot in the local state if not already set
            if (!assignedDepots[record.id] && record.assigned_depot) {
                setAssignedDepots(prev => ({ ...prev, [record.id]: record.assigned_depot }));
            }
        } else if (action === 'Detaylar') {
            setSelectedRecord(record);
            setIsDetailsOpen(true);
        } else if (action === 'YuklemeEmri') {
            if (record.load_order_pdf) {
                window.open(record.load_order_pdf, '_blank');
            } else {
                alert('Yükleme emri bulunamadı (Henüz oluşturulmamış).');
            }
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    };

    const customRenderers = {
        assigned_depot: (record) => {
            const isAssigned = record.assigned_depot && record.assigned_depot !== '';
            const isEditing = editingRows[record.id];

            if (!isAssigned || isEditing) {
                return (
                    <select
                        className="p-2 border border-gray-300 rounded-lg text-sm bg-white w-full"
                        value={assignedDepots[record.id] || record.assigned_depot || ''}
                        onChange={(e) => handleDepotChange(record.id, e.target.value)}
                    >
                        <option value="">Depo Seçiniz</option>
                        {depots.map(depot => (
                            <option key={depot.id} value={depot.id}>{depot.name}</option>
                        ))}
                    </select>
                );
            } else {
                // Find depot name
                const depot = depots.find(d => d.id === record.assigned_depot);
                return <span className="text-gray-700 font-medium">{depot ? depot.name : 'Bilinmeyen Depo'}</span>;
            }
        },
        status: (record) => (
            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                ${record.status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800 animate-blink' :
                    record.status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800 animate-blink' :
                        'bg-gray-100 text-gray-800'
                }`}>
                {record.status.toUpperCase()}
            </span>
        ),
        entry_time: (record) => formatTime(record.entry_time),
        assignment_time: (record) => formatTime(record.assignment_time),
        loading_time: (record) => formatTime(record.loading_time),
        actions: (record) => {
            const isAssigned = record.assigned_depot && record.assigned_depot !== '';
            const isEditing = editingRows[record.id];

            if (!isAssigned || isEditing) {
                return (
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleAction('Depoya Ata', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-indigo-600 text-white hover:bg-indigo-700"
                        >
                            <ArrowRightLeft size={14} />
                            Depoya Ata
                        </button>
                        <button
                            onClick={() => handleAction('Detaylar', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-gray-500 text-white hover:bg-gray-600"
                        >
                            <Info size={14} />
                        </button>
                    </div>
                );
            } else {
                return (
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleAction('YuklemeEmri', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-red-500 text-white hover:bg-red-600"
                            title="Yükleme Emri"
                        >
                            <Package size={14} />
                        </button>
                        <button
                            onClick={() => handleAction('Güncelle', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-orange-500 text-white hover:bg-orange-600"
                        >
                            <ArrowRightLeft size={14} />
                            Güncelle
                        </button>
                        <button
                            onClick={() => handleAction('Detaylar', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-gray-500 text-white hover:bg-gray-600"
                        >
                            <Info size={14} />
                        </button>
                    </div>
                );
            }
        }
    };

    const columns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

    return (
        <>
            <DataTable
                data={entries}
                columns={columns}
                title="Atama İşlemleri"
                actionButtons={[]} // We are using customRenderers for actions
                customRenderers={customRenderers}
                onAction={handleAction}
                showNewRecordButton={false}
                onSettingsClick={() => setIsViewSettingsOpen(true)}
                onExportPdf={() => alert("PDF çıktısı hazırlanıyor...")}
                onExportExcel={() => alert("Excel çıktısı hazırlanıyor...")}
            />

            <ViewSettingsModal
                isOpen={isViewSettingsOpen}
                onClose={() => setIsViewSettingsOpen(false)}
                columns={configColumns}
                onColumnChange={(newCols) => saveConfig(newCols)}
            />

            <DetailsModal
                isOpen={isDetailsOpen}
                onClose={() => setIsDetailsOpen(false)}
                record={selectedRecord}
                depots={depots}
            />
        </>
    );
}
