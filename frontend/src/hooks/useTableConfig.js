import { useState, useEffect } from 'react';
import api from '../api';
import configService from '../services/configService';

export const useTableConfig = (tableName, defaultColumns = []) => {
    const [columns, setColumns] = useState(defaultColumns);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                // Fetch dynamic columns from the backend
                const dynamicColumns = await configService.fetchTableConfig(tableName);
                
                if (dynamicColumns && dynamicColumns.length > 0) {
                    // Use columns from backend (BusinessSettings)
                    setColumns(dynamicColumns);
                } else {
                    // Fall back to defaults if API returns nothing
                    setColumns(defaultColumns);
                }
            } catch (error) {
                console.error(`Error fetching config for ${tableName}:`, error);
                // Use defaults if API fails
                setColumns(defaultColumns);
            } finally {
                setLoading(false);
            }
        };

        if (tableName) {
            fetchConfig();
        } else {
            setLoading(false);
        }

        // Subscribe to column changes from BusinessSettings
        const unsubscribe = configService.subscribeToColumnChanges(tableName, () => {
            fetchConfig();
        });

        return unsubscribe;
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
