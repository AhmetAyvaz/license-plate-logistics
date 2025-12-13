import React, { useState, useEffect } from 'react';
import { Package, Info, Trash2 } from 'lucide-react';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import DetailsModal from './common/DetailsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { useDynamicActions } from '../hooks/useDynamicActions';
import { dynamicsAPI } from '../services/dynamicsService';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function LoadingOperations() {
    const [loadings, setLoadings] = useState([]);
    const [table, setTable] = useState(null);
    const [columns, setTableColumns] = useState([]);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    // Fetch dynamic columns from BusinessSettings, with fallback to defaults
    const { columns: configColumns, saveConfig } = useTableConfig('loading_table', DEFAULT_TABLE_CONFIGS['loading_table']);
    
    // Fetch dynamic row actions (buttons that appear on each row)
    const { rowActions, pageActions, loading: actionsLoading } = useDynamicActions(6); // table_id = 6

    const fetchData = async () => {
        try {
            setLoading(true);
            // Fetch table definition (loading_operations - ID: 6)
            const tableRes = await dynamicsAPI.getTable(6);
            setTable(tableRes.data);
            
            // Fetch columns
            const colsRes = await dynamicsAPI.getTableColumns(6);
            setTableColumns(colsRes.data);
            
            // Fetch records
            const recordsRes = await dynamicsAPI.getRecords(6);
            setLoadings(recordsRes.data);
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

                await dynamicsAPI.executeAction('loading_operations', record.id, dynamicAction.name);
                
                // Refresh data after action
                fetchData();
                alert(`${dynamicAction.label} işlemi başarıyla tamamlandı.`);
            } catch (error) {
                console.error(`Error executing action ${action}:`, error);
                alert(`${dynamicAction.label} işlemi sırasında hata oluştu.`);
            }
        } else if (action === 'Sil') {
            // Legacy hard-coded delete action (for backward compatibility)
            if (window.confirm('Bu yükleme kaydını silmek istediğinize emin misiniz?')) {
                try {
                    await dynamicsAPI.deleteRecord(record.id);
                    fetchData();
                } catch (error) {
                    console.error("Error deleting loading:", error);
                    alert("Silme işlemi sırasında hata oluştu.");
                }
            }
        } else if (action === 'Detaylar') {
            setSelectedRecord(record);
            setIsDetailsOpen(true);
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
        assigned_depot: (record) => {
            const depot = record.data?.assigned_depot || record.assigned_depot;
            return <span className="font-medium text-gray-700">{depot || '-'}</span>;
        },
        status: (record) => {
            const status = record.data?.status || record.status;
            return (
                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${status === 'yuklendi' ? 'bg-green-100 text-green-800' :
                        status === 'tamamlandi' ? 'bg-purple-100 text-purple-800' :
                            'bg-gray-100 text-gray-800'
                    }`}>
                    {status?.toUpperCase() || '-'}
                </span>
            );
        }
    };

    const displayData = loadings.map(record => ({
        ...record,
        id: record.id,
        plate: record.data?.plate,
        company: record.data?.company,
        weight1: record.data?.weight1,
        weight2: record.data?.weight2,
        net_weight: record.data?.net_weight,
        assigned_depot: record.data?.assigned_depot,
        status: record.data?.status,
        loading_time: record.data?.loading_time,
        completion_time: record.data?.completion_time,
    }));

    if (loading || actionsLoading) return <div className="p-6">Yükleniyor...</div>;

    return (
        <>
            <DataTable
                data={displayData}
                columns={viewColumns}
                title="Yükleme İşlemleri"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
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
        </>
    );
}
