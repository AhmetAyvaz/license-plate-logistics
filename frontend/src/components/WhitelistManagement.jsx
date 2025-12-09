import React, { useState, useEffect } from 'react';
import { Trash2, Edit } from 'lucide-react';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import api from '../api';

export default function WhitelistManagement() {
    const [data, setData] = useState([]);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);

    const { columns: configColumns, setColumns, saveConfig } = useTableConfig('whitelist_table', [
        { key: 'plate', label: 'Plaka', visible: true, order: 1 },
        { key: 'description', label: 'Açıklama', visible: true, order: 2 },
        { key: 'valid_until', label: 'Geçerlilik Tarihi', visible: true, order: 3 },
        { key: 'actions', label: 'İşlemler', visible: true, order: 4 },
    ]);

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

    const columns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

    const actionButtons = [
        { icon: Edit, label: 'Güncelle', colorClass: 'bg-blue-500 text-white', action: 'Update' },
        { icon: Trash2, label: 'Sil', colorClass: 'bg-red-500 text-white', action: 'Delete' },
    ];

    const handleAction = async (action, record) => {
        /* Placeholder for update/delete logic */
        if (action === 'Delete') {
            if (window.confirm("Bu kaydı silmek istediğinize emin misiniz?")) {
                try {
                    await api.delete(`whitelist/${record.id}/`);
                    fetchData();
                } catch (e) { console.error(e); }
            }
        } else if (action === 'Update') {
            alert(`Güncelleme modalı açılacak: ${record.plate}`);
        }
    };

    return (
        <>
            <DataTable
                data={data}
                columns={columns}
                title="Beyaz Liste Yönetimi"
                actionButtons={actionButtons}
                onAction={handleAction}
                onSettingsClick={() => setIsViewSettingsOpen(true)}
                showNewRecordButton={true}
                onNewRecordClick={() => alert("Yeni kayıt ekleme modalı açılacak.")}
                onExportPdf={() => alert("PDF İndiriliyor...")}
                onExportExcel={() => alert("Excel İndiriliyor...")}
            />
            <ViewSettingsModal
                isOpen={isViewSettingsOpen}
                onClose={() => setIsViewSettingsOpen(false)}
                columns={configColumns}
                onColumnChange={(newCols) => saveConfig(newCols)}
            />
        </>
    );
}
