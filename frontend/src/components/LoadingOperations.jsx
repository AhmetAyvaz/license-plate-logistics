import React, { useState, useEffect } from 'react';
import { Truck, Package, Info, RefreshCw, X } from 'lucide-react';
import { entryService } from '../services/entryService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import ViewSettingsModal from './common/ViewSettingsModal';
import DetailsModal from './common/DetailsModal';
import { useTableConfig } from '../hooks/useTableConfig';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function LoadingOperations() {
    const [entries, setEntries] = useState([]);
    const [depots, setDepots] = useState([]);
    const [isViewSettingsOpen, setIsViewSettingsOpen] = useState(false);
    const [updatingRows, setUpdatingRows] = useState({}); // Track rows in "update" mode
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const { columns: configColumns, setColumns, saveConfig } = useTableConfig('loading_table', DEFAULT_TABLE_CONFIGS['loading_table']);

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
        if (action === 'Yüklendi Olarak İşaretle') {
            try {
                await entryService.markLoaded(record.id);
                alert('Yükleme işlemi tamamlandı.');
                fetchData();
            } catch (error) {
                console.error("Loading error:", error);
                alert("İşlem sırasında hata oluştu.");
            }
        } else if (action === 'Yükleme Emri') {
            if (record.load_order_pdf) {
                window.open(record.load_order_pdf, '_blank');
            } else {
                alert('Yükleme emri bulunamadı.');
            }
        } else if (action === 'Detaylar') {
            setSelectedRecord(record);
            setIsDetailsOpen(true);
        } else if (action === 'Güncelle') {
            // Toggle update mode
            setUpdatingRows(prev => ({ ...prev, [record.id]: true }));
        } else if (action === 'İptal') {
            setUpdatingRows(prev => ({ ...prev, [record.id]: false }));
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
        actions: (record) => {
            const isLoaded = record.status === 'yuklendi';
            const isUpdating = updatingRows[record.id];

            if (isLoaded) {
                if (isUpdating) {
                    return (
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleAction('İptal', record)} // Just cancel update mode for now
                                className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-gray-500 text-white hover:bg-gray-600"
                            >
                                <X size={14} />
                                İptal
                            </button>
                            {/* Add actual update logic here if needed, e.g. revert status */}
                        </div>
                    );
                } else {
                    return (
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleAction('Güncelle', record)}
                                className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-blue-500 text-white hover:bg-blue-600"
                            >
                                <RefreshCw size={14} />
                                Güncelle
                            </button>
                            <button
                                onClick={() => handleAction('Yükleme Emri', record)}
                                className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-orange-500 text-white hover:bg-orange-600"
                            >
                                <Package size={14} />
                                Yükleme Emri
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
            } else {
                return (
                    <div className="flex gap-2">
                        <button
                            onClick={() => handleAction('Yüklendi Olarak İşaretle', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-green-600 text-white hover:bg-green-700"
                        >
                            <Truck size={14} />
                            Yüklendi
                        </button>
                        <button
                            onClick={() => handleAction('Yükleme Emri', record)}
                            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all bg-orange-500 text-white hover:bg-orange-600"
                        >
                            <Package size={14} />
                            Yükleme Emri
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
                title="Yükleme İşlemleri"
                actionButtons={[]} // Using customRenderers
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
