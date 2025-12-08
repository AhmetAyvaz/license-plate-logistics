import React, { useState, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

// Mock service for now
const whitelistService = {
    getAll: async () => [
        { id: 1, plate: '34 ABC 123', description: 'VIP Araç', valid_until: '2024-12-31' },
        { id: 2, plate: '34 XYZ 789', description: 'Personel Aracı', valid_until: '2024-12-31' },
    ]
};

export default function WhitelistManagement() {
    const [data, setData] = useState([]);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    // Use a default config or create one for whitelist
    const { columns: configColumns, setColumns, saveConfig } = useTableConfig('whitelist_table', [
        { key: 'plate', label: 'Plaka', visible: true, order: 1 },
        { key: 'description', label: 'Açıklama', visible: true, order: 2 },
        { key: 'valid_until', label: 'Geçerlilik Tarihi', visible: true, order: 3 },
        { key: 'actions', label: 'İşlemler', visible: true, order: 4 },
    ]);

    useEffect(() => {
        const fetchData = async () => {
            const result = await whitelistService.getAll();
            setData(result);
        };
        fetchData();
    }, []);

    const columns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

    const actionButtons = [
        { icon: Trash2, label: 'Sil', colorClass: 'bg-red-500 text-white', action: 'Sil' },
    ];

    return (
        <>
            <DataTable
                data={data}
                columns={columns}
                title="Beyaz Liste Yönetimi"
                actionButtons={actionButtons}
                onAction={() => { }}
                onSettingsClick={() => setIsViewSettingsOpen(true)}
                showNewRecordButton={true}
                onNewRecordClick={() => alert("Yeni kayıt ekleme henüz aktif değil.")}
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
