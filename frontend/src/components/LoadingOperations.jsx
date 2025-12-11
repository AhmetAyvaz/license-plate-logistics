import React, { useState, useEffect } from 'react';
import { Truck, Package, Info, RefreshCw, X } from 'lucide-react';
import { entryService } from '../services/entryService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import Button from './common/Button';

import DetailsModal from './common/DetailsModal';
import DynamicActionButtons from './common/DynamicActionButtons';
import ViewSettings from './common/ViewSettings';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function LoadingOperations() {
    const [entries, setEntries] = useState([]);
    const [depots, setDepots] = useState([]);
    const [updatingRows, setUpdatingRows] = useState({}); // Track rows in "update" mode
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    // Fetch dynamic columns from BusinessSettings, with fallback to defaults
    // Dinamik kolonları API'den çek (parametreler ekranından)
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('loading_operations');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['loading_table'].filter(c => c.visible).sort((a, b) => a.order - b.order)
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
            // Filter for assigned or loaded
            setEntries(entriesData.filter(e => ['atamasi_yapildi', 'yuklendi'].includes(e.status)));
            setDepots(depotsData);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAction = async (action, record) => {
        switch(action) {
            case 'mark_loaded':
            case 'Yüklendi Olarak İşaretle':
                try {
                    await entryService.markLoaded(record.id);
                    alert('Yükleme işlemi tamamlandı.');
                    fetchData();
                } catch (error) {
                    console.error("Loading error:", error);
                    alert("İşlem sırasında hata oluştu.");
                }
                break;
            case 'Yükleme Emri':
                if (record.load_order_pdf) {
                    window.open(record.load_order_pdf, '_blank');
                } else {
                    alert('Yükleme emri bulunamadı.');
                }
                break;
            case 'view':
            case 'Detaylar':
                setSelectedRecord(record);
                setIsDetailsOpen(true);
                break;
            case 'edit':
            case 'Güncelle':
                setUpdatingRows(prev => ({ ...prev, [record.id]: true }));
                break;
            case 'İptal':
                setUpdatingRows(prev => ({ ...prev, [record.id]: false }));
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
            const depot = depots.find(d => d.id === record.assigned_depot);
            return <span className="font-medium text-gray-700">{depot ? depot.name : (record.depot_name || 'Atanmadı')}</span>;
        },
        status: (record) => (
            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                ${record.status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800 animate-blink' :
                    record.status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800 animate-blink' :
                        record.status === 'yuklendi' ? 'bg-green-100 text-green-800' :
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
            const isLoaded = record.status === 'yuklendi';
            const isUpdating = updatingRows[record.id];

            if (isLoaded) {
                if (isUpdating) {
                    return (
                        <div className="flex gap-2">
                            <Button
                                onClick={() => handleAction('İptal', record)} // Just cancel update mode for now
                                variant="secondary"
                                size="sm"
                                icon={X}
                            >
                                İptal
                            </Button>
                            {/* Add actual update logic here if needed, e.g. revert status */}
                        </div>
                    );
                } else {
                    return (
                        <div className="flex gap-2">
                            <Button
                                onClick={() => handleAction('Güncelle', record)}
                                variant="purple"
                                size="sm"
                                icon={RefreshCw}
                            >
                                Güncelle
                            </Button>
                            <Button
                                onClick={() => handleAction('Yükleme Emri', record)}
                                variant="warning"
                                size="sm"
                                icon={Package}
                            >
                                Yükleme Emri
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
            } else {
                return (
                    <div className="flex gap-2">
                        <Button
                            onClick={() => handleAction('Yüklendi Olarak İşaretle', record)}
                            variant="success"
                            size="sm"
                            icon={Truck}
                        >
                            Yüklendi
                        </Button>
                        <Button
                            onClick={() => handleAction('Yükleme Emri', record)}
                            variant="warning"
                            size="sm"
                            icon={Package}
                        >
                            Yükleme Emri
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
                title="Yükleme İşlemleri"
                actionButtons={[]} // Using customRenderers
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
                tableName="loading_operations"
            />
        </>
    );
}
