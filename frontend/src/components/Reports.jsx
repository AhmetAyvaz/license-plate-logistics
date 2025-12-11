import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FileText, Calendar, User } from 'lucide-react';
import ReportsUser from './ReportsUser';

import { reportService } from '../services/reportService';
import { depotService } from '../services/depotService';
import DataTable from './common/DataTable';
import ViewSettings from './common/ViewSettings';
import DynamicActionButtons from './common/DynamicActionButtons';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

const PlateReport = ({ depots }) => {
    const [plate, setPlate] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [results, setResults] = useState([]);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('plate_report');

    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['plate_report'].filter(c => c.visible).sort((a, b) => a.order - b.order)
        : dynamicCols
            .filter(col => col.is_visible !== false)
            .map(col => ({
                key: col.name || col.column_name,
                label: col.display_name,
                visible: true,
                order: col.order
            }))
            .sort((a, b) => a.order - b.order);

    const configColumns = allColumns.filter(col => {
        if (Object.keys(visibleColumns).length === 0) {
            return true;
        }
        return visibleColumns[col.key] !== false;
    });

    const handleSearch = async () => {
        try {
            const data = await reportService.getPlateReport(plate);
            setResults(data);
        } catch (error) {
            console.error("Error fetching plate report:", error);
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    };

    const handleAction = (action, record) => {
        console.log(`Action: ${action}`, record);
        alert(`İşlem: ${action}`);
    };

    const customRenderers = {
        status: (record) => (
            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                ${record.status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800' :
                    record.status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800' :
                        record.status === 'yuklendi' ? 'bg-green-100 text-green-800' :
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
            const işlemlerColumn = configColumns.find(col => col.key === 'işlemler' || col.key === 'actions');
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

    const columns = configColumns.filter(c => c.visible !== false).sort((a, b) => a.order - b.order);

    const handleNewRecord = () => {
        alert("Yeni plaka kaydı oluşturma modalı açılacak.");
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-4 items-end bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Plaka</label>
                    <input
                        type="text"
                        className="w-full p-2 border rounded-lg"
                        value={plate}
                        onChange={(e) => setPlate(e.target.value)}
                        placeholder="Plaka giriniz..."
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Tarihi</label>
                    <input
                        type="date"
                        className="w-full p-2 border rounded-lg"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                </div>
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş Tarihi</label>
                    <input
                        type="date"
                        className="w-full p-2 border rounded-lg"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </div>
                <button
                    onClick={handleSearch}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    Sorgula
                </button>
            </div>
            <DataTable
                data={results}
                columns={columns}
                title="Plaka Bazlı Rapor Sonuçları"
                actionButtons={[]}
                customRenderers={customRenderers}
                onAction={handleAction}
                showNewRecordButton={true}
                onNewRecordClick={handleNewRecord}
                onSettingsClick={() => setShowViewSettings(true)}
            />
            <ViewSettings
                isOpen={showViewSettings}
                onClose={() => setShowViewSettings(false)}
                columns={allColumns}
                onColumnVisibilityChange={setVisibleColumns}
                tableName="plate_report"
            />
        </div>
    );
};

const DailyReport = ({ depots }) => {
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [results, setResults] = useState([]);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('daily_report');

    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['daily_report'].filter(c => c.visible).sort((a, b) => a.order - b.order)
        : dynamicCols
            .filter(col => col.is_visible !== false)
            .map(col => ({
                key: col.name || col.column_name,
                label: col.display_name,
                visible: true,
                order: col.order
            }))
            .sort((a, b) => a.order - b.order);

    const configColumns = allColumns.filter(col => {
        if (Object.keys(visibleColumns).length === 0) {
            return true;
        }
        return visibleColumns[col.key] !== false;
    });

    const handleSearch = async () => {
        try {
            const data = await reportService.getDailyReport(date);
            setResults(data);
        } catch (error) {
            console.error("Error fetching daily report:", error);
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    };

    const handleAction = (action, record) => {
        console.log(`Action: ${action}`, record);
        alert(`İşlem: ${action}`);
    };

    const customRenderers = {
        status: (record) => (
            <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                ${record.status === 'bekleniyor' ? 'bg-yellow-100 text-yellow-800' :
                    record.status === 'atamasi_yapildi' ? 'bg-blue-100 text-blue-800' :
                        record.status === 'yuklendi' ? 'bg-green-100 text-green-800' :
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
            const işlemlerColumn = configColumns.find(col => col.key === 'işlemler' || col.key === 'actions');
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

    const columns = configColumns.filter(c => c.visible !== false).sort((a, b) => a.order - b.order);

    const handleNewRecord = () => {
        alert("Yeni günlük operasyon kaydı oluşturma modalı açılacak.");
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-4 items-end bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tarih</label>
                    <input
                        type="date"
                        className="w-full p-2 border rounded-lg"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                    />
                </div>
                <button
                    onClick={handleSearch}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    Sorgula
                </button>
            </div>
            <DataTable
                data={results}
                columns={columns}
                title="Günlük Rapor Sonuçları"
                actionButtons={[]}
                customRenderers={customRenderers}
                onAction={handleAction}
                showNewRecordButton={true}
                onNewRecordClick={handleNewRecord}
                onSettingsClick={() => setShowViewSettings(true)}
            />
            <ViewSettings
                isOpen={showViewSettings}
                onClose={() => setShowViewSettings(false)}
                columns={allColumns}
                onColumnVisibilityChange={setVisibleColumns}
                tableName="daily_report"
            />
        </div>
    );
};

export default function Reports() {
    const location = useLocation();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('plate');
    const [depots, setDepots] = useState([]);

    useEffect(() => {
        const fetchDepots = async () => {
            try {
                const data = await depotService.getAll();
                setDepots(data);
            } catch (error) {
                console.error("Error fetching depots:", error);
            }
        };
        fetchDepots();
    }, []);

    useEffect(() => {
        // Sync active tab with URL path
        if (location.pathname.includes('/reports/plate')) {
            setActiveTab('plate');
        } else if (location.pathname.includes('/reports/daily')) {
            setActiveTab('daily');
        } else if (location.pathname.includes('/reports/user')) {
            setActiveTab('user');
        }
    }, [location.pathname]);

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        navigate(`/reports/${tabId}`);
    };

    const tabs = [
        { id: 'plate', label: 'Plaka Bazlı Rapor', icon: FileText },
        { id: 'daily', label: 'Günlük Rapor', icon: Calendar },
        { id: 'user', label: 'Kullanıcı Raporu', icon: User },
    ];

    return (
        <div className="space-y-6">
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-xl w-fit">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => handleTabChange(tab.id)}
                            className={`
                                flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all
                                ${activeTab === tab.id
                                    ? 'bg-white text-blue-600 shadow-sm'
                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-200'
                                }
                            `}
                        >
                            <Icon size={18} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
                {activeTab === 'plate' && <PlateReport depots={depots} />}
                {activeTab === 'daily' && <DailyReport depots={depots} />}
                {activeTab === 'user' && <ReportsUser />}
            </div>
        </div>
    );
}
