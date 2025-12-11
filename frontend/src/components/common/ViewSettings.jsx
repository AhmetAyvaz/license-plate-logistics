import React, { useState, useEffect } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';

/**
 * ViewSettings Modal Component
 * Allows users to toggle column visibility for the current view
 * 
 * @param {boolean} isOpen - Modal open/close state
 * @param {Function} onClose - Callback to close modal
 * @param {Array} columns - Array of column objects with {key, label, visible}
 * @param {Function} onColumnVisibilityChange - Callback when visibility changes
 * @param {string} tableName - Name of the table (for localStorage key)
 */
export default function ViewSettings({
    isOpen,
    onClose,
    columns,
    onColumnVisibilityChange,
    tableName = 'default'
}) {
    const [visibleColumns, setVisibleColumns] = useState({});
    const [hasChanged, setHasChanged] = useState(false);

    // localStorage key'i
    const storageKey = `view_settings_${tableName}`;

    // Component mount olduğunda localStorage'dan yükle
    useEffect(() => {
        if (isOpen && columns.length > 0) {
            // localStorage'dan mevcut ayarları al
            const savedSettings = localStorage.getItem(storageKey);
            let columnVisibility = {};

            if (savedSettings) {
                try {
                    columnVisibility = JSON.parse(savedSettings);
                } catch (e) {
                    console.warn('Failed to parse saved view settings:', e);
                }
            }

            // Tüm kolonları default visible olarak ayarla
            const initialVisibility = {};
            columns.forEach(col => {
                initialVisibility[col.key] = columnVisibility[col.key] !== undefined 
                    ? columnVisibility[col.key] 
                    : (col.visible !== false); // API'den hidden olmayanlar default true
            });

            setVisibleColumns(initialVisibility);
            setHasChanged(false);
        }
    }, [isOpen, columns, tableName, storageKey]);

    const handleToggle = (columnKey) => {
        setVisibleColumns(prev => ({
            ...prev,
            [columnKey]: !prev[columnKey]
        }));
        setHasChanged(true);
    };

    const handleApply = () => {
        // localStorage'a kaydet
        localStorage.setItem(storageKey, JSON.stringify(visibleColumns));

        // Parent component'e notify et
        if (onColumnVisibilityChange) {
            onColumnVisibilityChange(visibleColumns);
        }

        setHasChanged(false);
        onClose();
    };

    const handleReset = () => {
        // Tüm kolonları visible yap
        const allVisible = {};
        columns.forEach(col => {
            allVisible[col.key] = true;
        });
        setVisibleColumns(allVisible);
        setHasChanged(true);
    };

    if (!isOpen) return null;

    const visibleCount = Object.values(visibleColumns).filter(v => v).length;
    const totalCount = columns.length;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-xl font-bold text-gray-900">Görünüm Ayarları</h3>
                    <button 
                        onClick={onClose}
                        className="p-1 hover:bg-gray-100 rounded-lg transition"
                    >
                        <X size={24} className="text-gray-600" />
                    </button>
                </div>

                {/* Info */}
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-gray-700">
                        Görmek istediğiniz sütunları seçin. Ayarlar bu oturum boyunca geçerli olacaktır.
                    </p>
                    <p className="text-xs text-gray-600 mt-2">
                        Görünür: <span className="font-bold text-blue-600">{visibleCount}/{totalCount}</span>
                    </p>
                </div>

                {/* Column List */}
                <div className="space-y-2 mb-6 max-h-[50vh] overflow-y-auto border rounded-lg p-3 bg-gray-50">
                    {columns.map((column) => (
                        <label 
                            key={column.key}
                            className="flex items-center p-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                        >
                            <input
                                type="checkbox"
                                checked={visibleColumns[column.key] || false}
                                onChange={() => handleToggle(column.key)}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="ml-3 flex-1 text-sm font-medium text-gray-700">
                                {column.label}
                            </span>
                            {visibleColumns[column.key] ? (
                                <Eye size={16} className="text-green-600" />
                            ) : (
                                <EyeOff size={16} className="text-gray-400" />
                            )}
                        </label>
                    ))}
                </div>

                {/* Actions */}
                <div className="flex gap-3 border-t pt-4">
                    <button
                        onClick={handleReset}
                        className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                    >
                        Sıfırla
                    </button>
                    <button
                        onClick={onClose}
                        className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition font-medium"
                    >
                        İptal
                    </button>
                    <button
                        onClick={handleApply}
                        disabled={!hasChanged}
                        className={`flex-1 px-4 py-2 rounded-lg transition font-medium text-white ${
                            hasChanged
                                ? 'bg-blue-600 hover:bg-blue-700'
                                : 'bg-gray-300 cursor-not-allowed'
                        }`}
                    >
                        Uygula
                    </button>
                </div>
            </div>
        </div>
    );
}
