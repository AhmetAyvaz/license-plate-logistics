import React from 'react';
import { X } from 'lucide-react';

export default function ViewSettingsModal({ isOpen, onClose, columns, onColumnChange }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
                <div className="flex justify-between items-center border-b pb-4 mb-4">
                    <h3 className="text-xl font-bold text-gray-900">Görünüm Ayarları</h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
                        <X size={24} />
                    </button>
                </div>
                <div className="space-y-3 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {columns.map((col, index) => (
                        <div key={col.key} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                            <span className="text-gray-700 font-medium">{col.label}</span>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                    type="checkbox"
                                    className="sr-only peer"
                                    checked={col.visible}
                                    onChange={() => {
                                        const newColumns = [...columns];
                                        newColumns[index].visible = !newColumns[index].visible;
                                        onColumnChange(newColumns);
                                    }}
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                            </label>
                        </div>
                    ))}
                </div>
                <div className="mt-6 flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors">
                        Tamam
                    </button>
                </div>
            </div>
        </div>
    );
}
