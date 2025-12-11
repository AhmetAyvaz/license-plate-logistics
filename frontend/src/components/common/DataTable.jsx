import React, { useState } from 'react';
import { Download, Plus, Settings2, ChevronLeft, ChevronRight, FileText, FileSpreadsheet } from 'lucide-react';
import Button from './Button';

export default function DataTable({
    data,
    columns,
    title,
    actionButtons,
    customRenderers,
    onAction,
    dataKey = 'id',
    showNewRecordButton = true,
    onNewRecordClick,
    showSettingsButton = true,
    onSettingsClick,
    onExportPdf,
    onExportExcel
}) {
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState({});
    const [hoveredColumn, setHoveredColumn] = useState(null);
    const itemsPerPage = 10;

    // Filter logic
    const filteredData = data.filter(item => {
        return Object.keys(filters).every(key => {
            if (!filters[key]) return true;
            // Handle nested properties or custom renderers if needed, but for now simple string match
            // For complex objects, this might need adjustment, but standard keys should work
            const itemValue = String(item[key] || '').toLowerCase();
            const filterValue = filters[key].toLowerCase();
            return itemValue.includes(filterValue);
        });
    });

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setCurrentPage(1); // Reset to first page on filter change
    };

    return (
        <div className="space-y-6">
            {title && (
                <div className="flex justify-between items-center pb-4 border-b border-gray-200">
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">{title}</h2>
                    <div className="flex gap-3">
                        {showSettingsButton && (
                            <button
                                onClick={onSettingsClick}
                                className="p-3 rounded-full text-gray-600 bg-gray-200 hover:bg-gray-300 transition-all shadow-sm flex items-center justify-center"
                                title="Görünüm Ayarları"
                            >
                                <Settings2 size={20} />
                            </button>
                        )}

                        {showNewRecordButton && (
                            <button
                                onClick={onNewRecordClick}
                                className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-md shadow-blue-500/30 flex items-center justify-center"
                                title="Yeni Kayıt Ekle"
                            >
                                <Plus size={20} />
                            </button>
                        )}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-3xl shadow-2xl shadow-gray-200/50 overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                {columns.map(col => (
                                    <th
                                        key={col.key}
                                        className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider relative group"
                                        style={{ minWidth: col.minWidth }}
                                        onMouseEnter={() => setHoveredColumn(col.key)}
                                        onMouseLeave={() => setHoveredColumn(null)}
                                    >
                                        <div className="flex flex-col gap-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <span>{col.label}</span>
                                                {col.key === 'actions' && (
                                                    <div className="flex gap-1">
                                                        {onExportPdf && (
                                                            <button
                                                                onClick={onExportPdf}
                                                                className="p-1.5 rounded-full text-red-600 bg-red-50 hover:bg-red-100 transition-all shadow-sm"
                                                                title="PDF İndir"
                                                            >
                                                                <FileText size={16} />
                                                            </button>
                                                        )}
                                                        {onExportExcel && (
                                                            <button
                                                                onClick={onExportExcel}
                                                                className="p-1.5 rounded-full text-green-600 bg-green-50 hover:bg-green-100 transition-all shadow-sm"
                                                                title="Excel İndir"
                                                            >
                                                                <FileSpreadsheet size={16} />
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Filter Input */}
                                            {col.key !== 'actions' && (
                                                <div className={`transition-all duration-200 overflow-hidden ${(hoveredColumn === col.key || filters[col.key]) ? 'max-h-10 opacity-100' : 'max-h-0 opacity-0'
                                                    }`}>
                                                    <input
                                                        type="text"
                                                        placeholder={`${col.label} Ara...`}
                                                        value={filters[col.key] || ''}
                                                        onChange={(e) => handleFilterChange(col.key, e.target.value)}
                                                        className={`w-full p-1.5 text-xs font-normal border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all 
                                                            ${filters[col.key] ? 'border-blue-400 bg-blue-50' : 'border-gray-300'}`}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {currentItems.map((record) => (
                                <tr key={record[dataKey]} className="hover:bg-gray-50 transition-colors">
                                    {columns.map(col => (
                                        <td key={col.key} className={`px-6 py-4 text-sm ${col.key === 'işlemler' ? '' : 'whitespace-nowrap'}`}>
                                            {customRenderers && customRenderers[col.key]
                                                ? customRenderers[col.key](record, onAction)
                                                : (col.key === 'actions'
                                                    ? (
                                                        <div className="flex space-x-2">
                                                            {actionButtons.map(btn => (
                                                                <Button
                                                                    key={btn.label}
                                                                    variant={btn.variant || (btn.colorClass ? 'custom' : 'primary')} // Support legacy colorClass for now via custom handling or mapping
                                                                    size="sm"
                                                                    icon={btn.icon}
                                                                    onClick={() => onAction(btn.action, record)}
                                                                    disabled={btn.disabled && btn.disabled(record)}
                                                                    className={btn.colorClass /* Carry over legacy classes for compatibility during refactor */}
                                                                >
                                                                    {btn.label}
                                                                </Button>
                                                            ))}
                                                        </div>
                                                    )
                                                    : <span className="text-gray-600">{record[col.key] || '-'}</span>
                                                )
                                            }
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="flex justify-between items-center text-sm text-gray-600 mt-4">
                <span>Toplam {filteredData.length} kayıt.</span>
                <div className="flex gap-2">
                    <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <span className="self-center">Sayfa {currentPage} / {totalPages || 1}</span>
                    <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
}
