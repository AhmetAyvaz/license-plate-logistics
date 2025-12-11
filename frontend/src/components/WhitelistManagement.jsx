import React, { useState, useEffect } from 'react';
import { Trash2, Edit } from 'lucide-react';
import DataTable from './common/DataTable';

import DynamicActionButtons from './common/DynamicActionButtons';
import ViewSettings from './common/ViewSettings';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import api from '../api';

export default function WhitelistManagement() {
    const [data, setData] = useState([]);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    // Dinamik kolonları API'den çek (parametreler ekranından)
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('whitelist');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? [
            { key: 'plate', label: 'Plaka', visible: true, order: 1 },
            { key: 'description', label: 'Açıklama', visible: true, order: 2 },
            { key: 'valid_until', label: 'Geçerlilik Tarihi', visible: true, order: 3 },
            { key: 'actions', label: 'İşlemler', visible: true, order: 4 },
        ]
        : dynamicCols
            .filter(col => col.is_visible !== false)
            .map(col => ({
                key: col.name || col.column_name,
                label: col.display_name,
                visible: true,
                order: col.order
            }))
            .sort((a, b) => a.order - b.order);

    // View settings'e göre kolonları filter et
    const columns = allColumns.filter(col => {
        if (Object.keys(visibleColumns).length === 0) {
            return true;
        }
        return visibleColumns[col.key] !== false;
    });

    const fetchData = async () => {
        try {
            // Assuming endpoint exists or using placeholder
            // Actually I should check if backend has whitelist endpoint. 
            // Config/views.py has WhiteListViewSet at 'whitelist'.
            const res = await api.get('whitelist/');
            setData(res.data);
        } catch (error) {
            console.error("Error fetching whitelist:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const actionButtons = [
        { icon: Edit, label: 'Güncelle', colorClass: 'bg-blue-500 text-white', action: 'Update' },
        { icon: Trash2, label: 'Sil', colorClass: 'bg-red-500 text-white', action: 'Delete' },
    ];

    const handleAction = async (action, record) => {
        /* Placeholder for update/delete logic */
        switch(action) {
            case 'delete':
            case 'Delete':
                if (window.confirm("Bu kaydı silmek istediğinize emin misiniz?")) {
                    try {
                        await api.delete(`whitelist/${record.id}/`);
                        fetchData();
                    } catch (e) { console.error(e); }
                }
                break;
            case 'edit':
            case 'Update':
                alert(`Güncelleme modalı açılacak: ${record.plate}`);
                break;
            default:
                console.warn('Unknown action:', action);
        }
    };

    const customRenderers = {
        işlemler: (record) => {
            // Get buttons from the işlemler column config
            const işlemlerColumn = dynamicCols.find(col => col.name === 'işlemler');
            if (işlemlerColumn && işlemlerColumn.button_color) {
                return <DynamicActionButtons 
                    buttons={işlemlerColumn.button_color} 
                    record={record} 
                    onAction={handleAction} 
                />;
            }
            return null;
        }
    };

    return (
        <>
            <DataTable
                data={data}
                columns={columns}
                title="Beyaz Liste Yönetimi"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
                onSettingsClick={() => setShowViewSettings(true)}
                showNewRecordButton={true}
                onNewRecordClick={() => alert("Yeni kayıt ekleme modalı açılacak.")}
                onExportPdf={() => alert("PDF İndiriliyor...")}
                onExportExcel={() => alert("Excel İndiriliyor...")}
            />

            <ViewSettings
                isOpen={showViewSettings}
                onClose={() => setShowViewSettings(false)}
                columns={allColumns}
                onColumnVisibilityChange={setVisibleColumns}
                tableName="whitelist"
            />
        </>
    );
}
