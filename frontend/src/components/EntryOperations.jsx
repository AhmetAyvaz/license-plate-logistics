import React, { useState, useEffect } from 'react';
import { Package, Trash2, X, Info, RefreshCw } from 'lucide-react';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import DetailsModal from './common/DetailsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { useDynamicActions } from '../hooks/useDynamicActions';
import { dynamicsAPI } from '../services/dynamicsService';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import api from '../api';

export default function EntryOperations() {
    const [entries, setEntries] = useState([]);
    const [table, setTable] = useState(null);
    const [columns, setTableColumns] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        plate: '',
        company: '',
        weight_count_target: 2,
        weight1: 0,
        weight2: 0,
        tare: 0,
        net_weight: 0,
        status: 'bekleniyor',
        entry_time: new Date().toISOString(),
        entry_user: 'op_user'
    });

    // Fetch dynamic columns from BusinessSettings, with fallback to defaults
    const { columns: configColumns, saveConfig } = useTableConfig('entry_table', DEFAULT_TABLE_CONFIGS['entry_table']);
    
    // Fetch dynamic row actions (buttons that appear on each row)
    const { rowActions, pageActions, loading: actionsLoading } = useDynamicActions(4); // table_id = 4

    const fetchData = async () => {
        try {
            setLoading(true);
            // Fetch table definition (vehicle_entries - ID: 4)
            const tableRes = await dynamicsAPI.getTable(4);
            setTable(tableRes.data);
            
            // Fetch columns
            const colsRes = await dynamicsAPI.getTableColumns(4);
            setTableColumns(colsRes.data);
            
            // Fetch records
            const recordsRes = await dynamicsAPI.getRecords(4);
            setEntries(recordsRes.data);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAction = async (action, record) => {
        // Check if it's a dynamic action
        const dynamicAction = rowActions.find(a => a.name === action);
        
        if (dynamicAction) {
            // Handle dynamic action
            try {
                if (dynamicAction.requires_confirmation) {
                    const confirmed = window.confirm(dynamicAction.confirmation_message || `${dynamicAction.label} işlemini gerçekleştirmek istediğinize emin misiniz?`);
                    if (!confirmed) return;
                }

                await dynamicsAPI.executeAction('vehicle_entries', record.id, dynamicAction.name);
                
                // Refresh data after action
                fetchData();
                alert(`${dynamicAction.label} işlemi başarıyla tamamlandı.`);
            } catch (error) {
                console.error(`Error executing action ${action}:`, error);
                alert(`${dynamicAction.label} işlemi sırasında hata oluştu.`);
            }
        } else if (action === 'Sil') {
            // Legacy hard-coded delete action (for backward compatibility)
            if (window.confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
                try {
                    await dynamicsAPI.deleteRecord(record.id);
                    fetchData();
                } catch (error) {
                    console.error("Error deleting entry:", error);
                    alert("Silme işlemi sırasında hata oluştu.");
                }
            }
        } else if (action === 'Detaylar') {
            setSelectedRecord(record);
            setIsDetailsOpen(true);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await dynamicsAPI.createRecord({
                table: table?.id || 4,
                data: formData,
                created_by: 'op_user'
            });
            setIsModalOpen(false);
            fetchData();
            setFormData({
                plate: '',
                company: '',
                weight_count_target: 2,
                weight1: 0,
                weight2: 0,
                tare: 0,
                net_weight: 0,
                status: 'bekleniyor',
                entry_time: new Date().toISOString(),
                entry_user: 'op_user'
            });
        } catch (error) {
            console.error("Error creating entry:", error);
            alert("Kayıt oluşturulurken hata oluştu.");
        }
    };

    const viewColumns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

    // Build action buttons: Dynamic actions + Static buttons
    const dynamicActionButtons = rowActions.map(action => ({
        icon: Info, // Could use action.button_icon if available
        label: action.label,
        action: action.name,
        colorClass: action.button_color || 'bg-blue-500 text-white',
        // Check visibility based on required_status
        disabled: (record) => {
            if (!action.required_status) return false;
            const recordStatus = record.data?.status || record.status;
            return recordStatus !== action.required_status;
        }
    }));

    const staticActionButtons = [
        { icon: Info, label: 'Detaylar', colorClass: 'bg-gray-500 text-white', action: 'Detaylar' },
        { icon: Trash2, label: 'Sil', colorClass: 'bg-red-500 text-white', action: 'Sil' },
    ];

    const actionButtons = [...dynamicActionButtons, ...staticActionButtons];

    const customRenderers = {
        status: (record) => {
            const status = record.data?.status || record.status;
            return (
                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800' :
                        status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800' :
                            status === 'yuklendi' ? 'bg-green-100 text-green-800' :
                                'bg-gray-100 text-gray-800'
                    }`}>
                    {status?.toUpperCase() || '-'}
                </span>
            );
        }
    };

    const displayData = entries.map(record => ({
        ...record,
        id: record.id,
        plate: record.data?.plate,
        company: record.data?.company,
        weight1: record.data?.weight1,
        weight2: record.data?.weight2,
        net_weight: record.data?.net_weight,
        status: record.data?.status,
        entry_time: record.data?.entry_time,
    }));

    if (loading || actionsLoading) return <div className="p-6">Yükleniyor...</div>;

    return (
        <>
            <DataTable
                data={displayData}
                columns={viewColumns}
                title="Sisteme Giriş İşlemleri"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
                onNewRecordClick={() => setIsModalOpen(true)}
                onSettingsClick={() => setIsViewSettingsOpen(true)}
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
            />

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-2xl">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900">Yeni Giriş Kaydı</h3>
                            <button onClick={() => setIsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                            <input
                                type="text" placeholder="Plaka" required
                                className="p-3 border rounded-lg"
                                value={formData.plate}
                                onChange={e => setFormData({ ...formData, plate: e.target.value })}
                            />
                            <input
                                type="text" placeholder="Firma Adı" required
                                className="p-3 border rounded-lg"
                                value={formData.company}
                                onChange={e => setFormData({ ...formData, company: e.target.value })}
                            />
                            <input
                                type="number" placeholder="Tartım Hedefi" min="1"
                                className="p-3 border rounded-lg"
                                value={formData.weight_count_target}
                                onChange={e => setFormData({ ...formData, weight_count_target: parseInt(e.target.value) })}
                            />
                            <input
                                type="number" placeholder="Ağırlık 1 (kg)" step="0.1"
                                className="p-3 border rounded-lg"
                                value={formData.weight1}
                                onChange={e => setFormData({ ...formData, weight1: parseFloat(e.target.value) })}
                            />
                            <input
                                type="number" placeholder="Ağırlık 2 (kg)" step="0.1"
                                className="p-3 border rounded-lg"
                                value={formData.weight2}
                                onChange={e => setFormData({ ...formData, weight2: parseFloat(e.target.value) })}
                            />
                            <input
                                type="number" placeholder="Tare (kg)" step="0.1"
                                className="p-3 border rounded-lg"
                                value={formData.tare}
                                onChange={e => setFormData({ ...formData, tare: parseFloat(e.target.value) })}
                            />
                            <div className="col-span-2 flex justify-end gap-3 mt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 bg-gray-500 text-white rounded-xl">İptal</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl">Kaydet</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
