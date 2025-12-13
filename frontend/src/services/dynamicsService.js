import api from '../api';

// DynamicTable Operations
export const dynamicsAPI = {
  // Tables
  getTables: () => api.get('/dynamics/tables/'),
  getTable: (id) => api.get(`/dynamics/tables/${id}/`),
  createTable: (data) => api.post('/dynamics/tables/', data),
  updateTable: (id, data) => api.put(`/dynamics/tables/${id}/`, data),
  deleteTable: (id) => api.delete(`/dynamics/tables/${id}/`),

  // Columns
  getColumns: (tableId) => api.get(`/dynamics/columns/?table_id=${tableId}`),
  getColumn: (id) => api.get(`/dynamics/columns/${id}/`),
  createColumn: (data) => api.post('/dynamics/columns/', data),
  updateColumn: (id, data) => api.put(`/dynamics/columns/${id}/`, data),
  deleteColumn: (id) => api.delete(`/dynamics/columns/${id}/`),
  getTableColumns: (tableId) => api.get(`/dynamics/tables/${tableId}/columns/`),

  // Statuses
  getStatuses: (tableId) => api.get(`/dynamics/statuses/?table_id=${tableId}`),
  getStatus: (id) => api.get(`/dynamics/statuses/${id}/`),
  createStatus: (data) => api.post('/dynamics/statuses/', data),
  updateStatus: (id, data) => api.put(`/dynamics/statuses/${id}/`, data),
  deleteStatus: (id) => api.delete(`/dynamics/statuses/${id}/`),
  getTableStatuses: (tableId) => api.get(`/dynamics/tables/${tableId}/statuses/`),

  // Records
  getRecords: (tableId) => api.get(`/dynamics/records/?table_id=${tableId}`),
  getRecord: (id) => api.get(`/dynamics/records/${id}/`),
  createRecord: (data) => api.post('/dynamics/records/', data),
  updateRecord: (id, data) => api.put(`/dynamics/records/${id}/`, data),
  deleteRecord: (id) => api.delete(`/dynamics/records/${id}/`),

  // Migration Logs
  getMigrationLogs: (tableId) => api.get(`/dynamics/migration-logs/?table_id=${tableId}`),

  // Lookup Tables
  getLookupTables: (tableId) => api.get(`/dynamics/lookup-tables/?table_id=${tableId}`),
  getLookupTable: (id) => api.get(`/dynamics/lookup-tables/${id}/`),
  createLookupTable: (data) => api.post('/dynamics/lookup-tables/', data),
  updateLookupTable: (id, data) => api.put(`/dynamics/lookup-tables/${id}/`, data),
  deleteLookupTable: (id) => api.delete(`/dynamics/lookup-tables/${id}/`),

  // Lookup Values
  getLookupValues: (lookupTableId) => api.get(`/dynamics/lookup-values/?lookup_table_id=${lookupTableId}`),
  getLookupValue: (id) => api.get(`/dynamics/lookup-values/${id}/`),
  createLookupValue: (data) => api.post('/dynamics/lookup-values/', data),
  updateLookupValue: (id, data) => api.put(`/dynamics/lookup-values/${id}/`, data),
  deleteLookupValue: (id) => api.delete(`/dynamics/lookup-values/${id}/`),

  // Actions
  getActions: (tableId, isRowAction = null) => {
    let url = `/dynamics/actions/?table_id=${tableId}`;
    if (isRowAction !== null) {
      url += `&is_row_action=${isRowAction}`;
    }
    return api.get(url);
  },
  getAction: (id) => api.get(`/dynamics/actions/${id}/`),
  createAction: (data) => api.post('/dynamics/actions/', data),
  updateAction: (id, data) => api.put(`/dynamics/actions/${id}/`, data),
  deleteAction: (id) => api.delete(`/dynamics/actions/${id}/`),
  
  // Execute action
  executeAction: (tableName, rowId, actionName) => api.post('/dynamics/actions/execute_action/', {
    table_name: tableName,
    row_id: rowId,
    action_name: actionName,
  }),
};
