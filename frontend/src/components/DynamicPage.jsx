import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api';
import DataTable from './common/DataTable';
import { useTableConfig } from '../hooks/useTableConfig';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function DynamicPage() {
    const { pageId } = useParams();
    const [pageConfig, setPageConfig] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPageConfig = async () => {
            try {
                const response = await api.get('parameters/page_configs/');
                if (response.data && response.data.value) {
                    const config = response.data.value.find(p => p.id === pageId);
                    setPageConfig(config);
                }
            } catch (error) {
                console.error("Error fetching page config:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchPageConfig();
    }, [pageId]);

    if (loading) return <div className="p-6">Yükleniyor...</div>;
    if (!pageConfig) return <div className="p-6">Sayfa bulunamadı.</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">{pageConfig.title}</h2>

            {pageConfig.components && pageConfig.components.map((comp, index) => {
                if (comp.type === 'table') {
                    return <DynamicTable key={index} tableId={comp.tableId} title={comp.title} />;
                }
                if (comp.type === 'header') {
                    return <h3 key={index} className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">{comp.text}</h3>;
                }
                if (comp.type === 'button') {
                    return (
                        <button
                            key={index}
                            onClick={() => alert(`Action: ${comp.action}`)}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                        >
                            {comp.label}
                        </button>
                    );
                }
                if (comp.type === 'input') {
                    return (
                        <div key={index} className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">{comp.label}</label>
                            <input
                                type={comp.inputType || 'text'}
                                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                placeholder={`${comp.label} giriniz...`}
                            />
                        </div>
                    );
                }
                return null;
            })}
        </div>
    );
}

const DynamicTable = ({ tableId, title }) => {
    const [data, setData] = useState([]);
    // Use default config if exists, otherwise empty
    const defaultConfig = DEFAULT_TABLE_CONFIGS[tableId] || [];
    const { columns: configColumns } = useTableConfig(tableId, defaultConfig);
    const columns = configColumns.filter(c => c.visible).sort((a, b) => a.order - b.order);

    useEffect(() => {
        // Fetch data based on tableId? 
        // For now, let's assume we fetch from a generic endpoint or specific ones based on ID mapping
        // This is a simplification. Real dynamic tables might need dynamic endpoints.
        const fetchData = async () => {
            try {
                let endpoint = '';
                if (tableId === 'entry_table') endpoint = 'entries/';
                else if (tableId === 'assignment_table') endpoint = 'entries/'; // Filtered?

                if (endpoint) {
                    const response = await api.get(endpoint);
                    setData(response.data);
                }
            } catch (error) {
                console.error("Error fetching table data:", error);
            }
        };
        fetchData();
    }, [tableId]);

    return (
        <DataTable
            data={data}
            columns={columns}
            title={title}
            showNewRecordButton={false} // Configurable?
        />
    );
};
