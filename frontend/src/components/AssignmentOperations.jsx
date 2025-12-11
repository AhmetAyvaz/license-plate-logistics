import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Info, Package } from 'lucide-react';
import { entryService } from '../services/entryService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import Button from './common/Button';
import DetailsModal from './common/DetailsModal';
import DynamicActionButtons from './common/DynamicActionButtons';
import ViewSettings from './common/ViewSettings';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function AssignmentOperations() {
    const [entries, setEntries] = useState([]);
    const [depots, setDepots] = useState([]);
    const [assignedDepots, setAssignedDepots] = useState({});
    const [editingRows, setEditingRows] = useState({});
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    // Dinamik kolonları API'den çek (parametreler ekranından)
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('assignment_operations');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['assignment_table'].filter(c => c.visible).sort((a, b) => a.order - b.order)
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
        // Map button actions to actual handlers
        switch(action) {
            case 'assign_depot':
            case 'Depoya Ata':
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
                break;
            case 'edit':
            case 'Güncelle':
                setEditingRows(prev => ({ ...prev, [record.id]: true }));
                if (!assignedDepots[record.id] && record.assigned_depot) {
                    setAssignedDepots(prev => ({ ...prev, [record.id]: record.assigned_depot }));
                }
                break;
            case 'view':
            case 'Detaylar':
                setSelectedRecord(record);
                setIsDetailsOpen(true);
                break;
            case 'YuklemeEmri':
                if (record.load_order_pdf) {
                    window.open(record.load_order_pdf, '_blank');
                } else {
                    alert('Yükleme emri bulunamadı (Henüz oluşturulmamış).');
                }
                break;
            default:
                console.warn('Unknown action:', action);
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
        },
        actions: (record) => {
            const isAssigned = record.assigned_depot && record.assigned_depot !== '';
            const isEditing = editingRows[record.id];

            if (!isAssigned || isEditing) {
                return (
                    <div className="flex gap-2">
                        <Button
                            onClick={() => handleAction('Depoya Ata', record)}
                            variant="purple"
                            size="sm"
                            icon={ArrowRightLeft}
                        >
                            Depoya Ata
                        </Button>
                        <Button
                            onClick={() => handleAction('Detaylar', record)}
                            variant="secondary"
                            size="sm"
                            icon={Info}
                        >
                            Detaylar
                        </Button>
                    </div>
                );
            } else {
                return (
                    <div className="flex gap-2">
                        <Button
                            onClick={() => handleAction('YuklemeEmri', record)}
                            variant="warning"
                            size="sm"
                            icon={Package}
                        >
                            Yükleme Emri
                        </Button>
                        <Button
                            onClick={() => handleAction('Güncelle', record)}
                            variant="primary"
                            size="sm"
                            icon={ArrowRightLeft}
                        >
                            Güncelle
                        </Button>
                        <Button
                            onClick={() => handleAction('Detaylar', record)}
                            variant="secondary"
                            size="sm"
                            icon={Info}
                        >
                            Detaylar
                        </Button>
                    </div>
                );
            }
        }
    };

    return (
        <>
            <DataTable
                data={entries}
                columns={columns}
                title="Atama İşlemleri"
                actionButtons={[]} // We are using customRenderers for actions
                customRenderers={customRenderers}
                onAction={handleAction}
                onSettingsClick={() => setShowViewSettings(true)}
                showNewRecordButton={false}
                onExportPdf={() => alert("PDF çıktısı hazırlanıyor...")}
                onExportExcel={() => alert("Excel çıktısı hazırlanıyor...")}
            />

            <DetailsModal
                isOpen={isDetailsOpen}
                onClose={() => setIsDetailsOpen(false)}
                record={selectedRecord}
                depots={depots}
            />

            <ViewSettings
                isOpen={showViewSettings}
                onClose={() => setShowViewSettings(false)}
                columns={allColumns}
                onColumnVisibilityChange={setVisibleColumns}
                tableName="assignment_operations"
            />
        </>
    );
}
