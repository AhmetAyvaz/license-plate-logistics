import React, { useState, useEffect } from 'react';
import { Info, Trash2 } from 'lucide-react';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import DetailsModal from './common/DetailsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { useDynamicActions } from '../hooks/useDynamicActions';
import { dynamicsAPI } from '../services/dynamicsService';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function AssignmentOperations() {
    const [assignments, setAssignments] = useState([]);
    const [table, setTable] = useState(null);
    const [columns, setTableColumns] = useState([]);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    // Fetch dynamic columns from BusinessSettings, with fallback to defaults
    const { columns: configColumns, saveConfig } = useTableConfig('assignment_table', DEFAULT_TABLE_CONFIGS['assignment_table']);
    
    // Fetch dynamic row actions (buttons that appear on each row)
    const { rowActions, pageActions, loading: actionsLoading } = useDynamicActions(5); // table_id = 5

    const fetchData = async () => {
        try {
            setLoading(true);
            // Fetch table definition (assignment_operations - ID: 5)
            const tableRes = await dynamicsAPI.getTable(5);
            setTable(tableRes.data);
            
            // Fetch columns
            const colsRes = await dynamicsAPI.getTableColumns(5);
            setTableColumns(colsRes.data);
            
            // Fetch records
            const recordsRes = await dynamicsAPI.getRecords(5);
            setAssignments(recordsRes.data);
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

                await dynamicsAPI.executeAction('assignment_operations', record.id, dynamicAction.name);
                
                // Refresh data after action
                fetchData();
                alert(`${dynamicAction.label} işlemi başarıyla tamamlandı.`);
            } catch (error) {
                console.error(`Error executing action ${action}:`, error);
                alert(`${dynamicAction.label} işlemi sırasında hata oluştu.`);
            }
        } else if (action === 'Sil') {
            // Legacy hard-coded delete action (for backward compatibility)
            if (window.confirm('Bu atama kaydını silmek istediğinize emin misiniz?')) {
                try {
                    await dynamicsAPI.deleteRecord(record.id);
                    fetchData();
                } catch (error) {
                    console.error("Error deleting assignment:", error);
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
            return <span className="text-gray-700 font-medium">{depot || '-'}</span>;
        },
        status: (record) => {
            const status = record.data?.status || record.status;
            return (
                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                    }`}>
                    {status?.toUpperCase() || '-'}
                </span>
            );
        }
    };

    const displayData = assignments.map(record => ({
        ...record,
        id: record.id,
        plate: record.data?.plate,
        company: record.data?.company,
        assigned_depot: record.data?.assigned_depot,
        assigned_worker: record.data?.assigned_worker,
        status: record.data?.status,
    }));

    if (loading || actionsLoading) return <div className="p-6">Yükleniyor...</div>;

    return (
        <>
            <DataTable
                data={displayData}
                columns={viewColumns}
                title="Atama İşlemleri"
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
