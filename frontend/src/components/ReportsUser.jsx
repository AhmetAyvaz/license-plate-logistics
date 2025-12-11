import React, { useState, useEffect } from 'react';
import { reportService } from '../services/reportService';
import DataTable from './common/DataTable';
import ViewSettings from './common/ViewSettings';
import DynamicActionButtons from './common/DynamicActionButtons';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import api from '../api';

export default function ReportsUser() {
    const [username, setUsername] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [results, setResults] = useState([]);
    const [users, setUsers] = useState([]);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    const userReportDefaults = [
        { key: 'user', label: 'Kullanıcı', visible: true, order: 1 },
        { key: 'action', label: 'İşlem', visible: true, order: 2 },
        { key: 'target_plate', label: 'Plaka', visible: true, order: 3 },
        { key: 'details', label: 'Detaylar', visible: true, order: 4 },
        { key: 'timestamp', label: 'Tarih/Saat', visible: true, order: 5 },
    ];

    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('user_report');

    const allColumns = colsLoading 
        ? userReportDefaults.filter(c => c.visible).sort((a, b) => a.order - b.order)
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

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const res = await api.get('users/');
                setUsers(res.data);
            } catch (error) {
                console.error("Error fetching users for report:", error);
            }
        };
        fetchUsers();
    }, []);

    const handleSearch = async () => {
        try {
            const params = {};
            if (username) params.username = username;
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;

            const data = await reportService.getUserReport(params);
            setResults(data);
        } catch (error) {
            console.error("Error fetching user report:", error);
        }
    };

    const formatTime = (dateString) => {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('tr-TR');
    };

    const handleAction = (action, record) => {
        console.log(`Action: ${action}`, record);
        alert(`İşlem: ${action}`);
    };

    const customRenderers = {
        timestamp: (record) => formatTime(record.timestamp),
        details: (record) => (
            <span className="text-gray-600 text-sm truncate max-w-xs block" title={JSON.stringify(record.details)}>
                {typeof record.details === 'object' ? JSON.stringify(record.details) : record.details}
            </span>
        ),
        action: (record) => (
            <span className="font-medium text-blue-600">
                {record.action}
            </span>
        ),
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
        alert("Yeni kullanıcı işlem kaydı oluşturma modalı açılacak.");
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-4 items-end bg-gray-50 p-4 rounded-xl border border-gray-100">
                <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Kullanıcı</label>
                    <select
                        className="w-full p-2 border rounded-lg"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    >
                        <option value="">Tüm Kullanıcılar</option>
                        {users.map(u => (
                            <option key={u.id} value={u.username}>{u.username} ({u.first_name} {u.last_name})</option>
                        ))}
                    </select>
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
                title="Kullanıcı İşlem Raporu"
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
                tableName="user_report"
            />
        </div>
    );
}
