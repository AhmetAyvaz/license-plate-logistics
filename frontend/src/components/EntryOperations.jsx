import React, { useState, useEffect } from 'react';
import { Package, Trash2, X, Info, RefreshCw } from 'lucide-react';
import { entryService } from '../services/entryService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import DetailsModal from './common/DetailsModal';
import DynamicActionButtons from './common/DynamicActionButtons';
import ViewSettings from './common/ViewSettings';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function EntryOperations() {
    const [entries, setEntries] = useState([]);
    const [depots, setDepots] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});
    const [formData, setFormData] = useState({
        company: '',
        plate: '',
        weight_count_target: 2,
        transaction_type: 'Giris',
        load_order_pdf: null
    });

    // Dinamik kolonları API'den çek (parametreler ekranından)
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('vehicle_entries');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['entry_table'].filter(c => c.visible).sort((a, b) => a.order - b.order)
        : dynamicCols
            .filter(col => col.is_visible !== false) // Sadece visible olanlar
            .map(col => ({
                key: col.name || col.column_name, // API'den gelen 'name' field'ını kullan
                label: col.display_name,
                visible: true,
                order: col.order
            }))
            .sort((a, b) => a.order - b.order);

    // View settings'e göre kolonları filter et
    const columns = allColumns.filter(col => {
        // Eğer visibleColumns boşsa tüm kolonları göster
        if (Object.keys(visibleColumns).length === 0) {
            return true;
        }
        // Aksi takdirde user preferences'ı kontrol et
        return visibleColumns[col.key] !== false;
    });

    const fetchData = async () => {
        try {
            const [entriesData, depotsData] = await Promise.all([
                entryService.getAll(),
                depotService.getAll()
            ]);
            setEntries(entriesData);
            setDepots(depotsData);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAction = async (action, record) => {
        // Map button actions to actual handlers
        switch(action) {
            case 'delete':
            case 'Sil':
                if (window.confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
                    try {
                        await entryService.delete(record.id);
                        fetchData();
                    } catch (error) {
                        console.error("Error deleting entry:", error);
                        alert("Silme işlemi sırasında hata oluştu.");
                    }
                }
                break;
            case 'create_loading_order':
            case 'Yükleme Emri':
                if (record.load_order_pdf) {
                    window.open(record.load_order_pdf, '_blank');
                } else {
                    alert('Yükleme emri bulunamadı.');
                }
                break;
            case 'edit':
            case 'Güncelle':
                alert("Güncelleme özelliği henüz tam olarak aktif değil.");
                break;
            case 'view':
            case 'Detaylar':
                setSelectedRecord(record);
                setIsDetailsOpen(true);
                break;
            default:
                console.warn('Unknown action:', action);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = new FormData();
        Object.keys(formData).forEach(key => {
            if (formData[key] !== null) {
                data.append(key, formData[key]);
            }
        });

        try {
            await entryService.create(data);
            setIsModalOpen(false);
            fetchData();
            setFormData({ company: '', plate: '', weight_count_target: 2, transaction_type: 'Giris', load_order_pdf: null });
        } catch (error) {
            console.error("Error creating entry:", error);
            alert("Kayıt oluşturulurken hata oluştu.");
        }
    };

    const actionButtons = [
        { icon: Package, label: 'Yükleme Emri', colorClass: 'bg-orange-500 text-white', action: 'Yükleme Emri' },
        { icon: RefreshCw, label: 'Güncelle', colorClass: 'bg-blue-500 text-white', action: 'Güncelle' },
        { icon: Info, label: 'Detaylar', colorClass: 'bg-gray-500 text-white', action: 'Detaylar' },
        { icon: Trash2, label: 'Sil', colorClass: 'bg-red-500 text-white', action: 'Sil' },
    ];

    const formatTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    };

    const customRenderers = {
        status: (record) => (
            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                ${record.status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800 animate-blink' :
                    record.status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800 animate-blink' :
                        record.status === 'yuklendi' ? 'bg-green-100 text-green-800 animate-blink' :
                            'bg-gray-100 text-gray-800'
                }`}>
                {record.status.toUpperCase()}
            </span>
        ),
        assigned_depot: (record) => {
            const depot = depots.find(d => d.id === record.assigned_depot);
            return <span className="font-medium text-gray-700">{depot ? depot.name : (record.depot_name || '')}</span>;
        },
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
        }
    };

    return (
        <>
            <DataTable
                data={entries}
                columns={columns}
                title="Sisteme Giriş İşlemleri"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
                onNewRecordClick={() => setIsModalOpen(true)}
                onSettingsClick={() => setShowViewSettings(true)}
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
                tableName="vehicle_entries"
            />

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-2xl">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900">Yeni Kayıt Girişi</h3>
                            <button onClick={() => setIsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                            <input
                                type="text" placeholder="Firma Adı" required
                                className="p-3 border rounded-lg"
                                value={formData.company}
                                onChange={e => setFormData({ ...formData, company: e.target.value })}
                            />
                            <input
                                type="text" placeholder="Plaka (Örn: 34 ABC 123)" required
                                className="p-3 border rounded-lg"
                                value={formData.plate}
                                onChange={e => setFormData({ ...formData, plate: e.target.value })}
                            />
                            <select
                                className="p-3 border rounded-lg"
                                value={formData.transaction_type}
                                onChange={e => setFormData({ ...formData, transaction_type: e.target.value })}
                            >
                                <option value="Giris">Hammadde Bırakma</option>
                                <option value="Cikis">Malzeme Çıkışı</option>
                            </select>
                            <input
                                type="file" accept=".pdf"
                                className="col-span-2 p-3 border rounded-lg"
                                onChange={e => setFormData({ ...formData, load_order_pdf: e.target.files[0] })}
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
