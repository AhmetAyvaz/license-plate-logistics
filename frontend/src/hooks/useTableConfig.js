import { useState, useEffect } from 'react';
import api from '../api';

export const useTableConfig = (tableName, defaultColumns) => {
    const [columns, setColumns] = useState(defaultColumns);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const response = await api.get(`table-settings/${tableName}/`);
                if (response.data && response.data.columns && response.data.columns.length > 0) {
                    // Merge saved config with default columns to handle new code-level columns
                    // or just use saved config if we trust it fully.
                    // For now, let's trust the saved config but maybe ensure all keys exist?
                    // Simpler: Use saved config.
                    setColumns(response.data.columns);
                }
            } catch (error) {
                // If 404 or error, use defaults
                // console.log(`No config found for ${tableName}, using defaults.`);
            } finally {
                setLoading(false);
            }
        };

        if (tableName) {
            fetchConfig();
        } else {
            setLoading(false);
        }
    }, [tableName]);

    const saveConfig = async (newColumns) => {
        try {
            // Check if exists first (PUT) or create (POST)
            // Since ViewSet handles this by ID usually, but we want by table_name.
            // We might need a custom action or just try to get ID first.
            // But our lookup_field is table_name. So PUT should work if it exists.

            // First try to get it to see if it exists
            try {
                await api.get(`table-settings/${tableName}/`);
                await api.put(`table-settings/${tableName}/`, {
                    table_name: tableName,
                    columns: newColumns
                });
            } catch (e) {
                await api.post('table-settings/', {
                    table_name: tableName,
                    columns: newColumns
                });
            }
            setColumns(newColumns);
            return true;
        } catch (error) {
            console.error("Error saving table config:", error);
            return false;
        }
    };

    return { columns, setColumns, saveConfig, loading };
};
