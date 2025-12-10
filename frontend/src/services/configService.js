import api from '../api';

/**
 * Fetch dynamic table configuration from backend
 * Returns columns that were configured in BusinessSettings
 */
export const fetchTableConfig = async (tableName) => {
  try {
    const tableNameMap = {
      'entry_table': 'vehicle_entries',
      'assignment_table': 'assignment_operations', 
      'loading_table': 'loading_operations'
    };

    const backendTableName = tableNameMap[tableName] || tableName;
    
    const response = await api.get(`/api/dynamics/tables/${backendTableName}/columns/`);
    
    if (response.data && Array.isArray(response.data)) {
      // Transform backend columns to frontend column config format
      return response.data.map(col => ({
        key: col.field_name,
        label: col.display_name,
        type: col.data_type || 'string',
        sortable: true,
        resizable: true,
        editable: col.is_editable === true,
        width: 150,
        required: col.data_type?.includes('required') || false
      }));
    }
    
    return [];
  } catch (error) {
    console.error(`Error fetching table config for ${tableName}:`, error);
    return [];
  }
};

/**
 * Fetch all available tables with their columns
 */
export const fetchAllTablesConfig = async () => {
  try {
    const response = await api.get('/api/dynamics/tables/');
    
    if (response.data && Array.isArray(response.data)) {
      const config = {};
      
      for (const table of response.data) {
        config[table.table_name] = {
          columns: table.columns?.map(col => ({
            key: col.field_name,
            label: col.display_name,
            type: col.data_type || 'string',
            sortable: true,
            resizable: true,
            editable: col.is_editable === true,
            width: 150,
            required: col.data_type?.includes('required') || false
          })) || []
        };
      }
      
      return config;
    }
    
    return {};
  } catch (error) {
    console.error('Error fetching all tables config:', error);
    return {};
  }
};

/**
 * Subscribe to column changes
 * Allows components to listen for real-time updates from BusinessSettings
 */
let columnChangeListeners = {};

export const subscribeToColumnChanges = (tableName, callback) => {
  if (!columnChangeListeners[tableName]) {
    columnChangeListeners[tableName] = [];
  }
  
  columnChangeListeners[tableName].push(callback);
  
  // Return unsubscribe function
  return () => {
    columnChangeListeners[tableName] = columnChangeListeners[tableName].filter(
      cb => cb !== callback
    );
  };
};

export const notifyColumnChange = (tableName) => {
  if (columnChangeListeners[tableName]) {
    columnChangeListeners[tableName].forEach(callback => callback());
  }
};

export default {
  fetchTableConfig,
  fetchAllTablesConfig,
  subscribeToColumnChanges,
  notifyColumnChange
};
