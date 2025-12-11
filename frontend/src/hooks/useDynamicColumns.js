import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

/**
 * Dinamik kolon bilgisini API'den çeker
 * Parametrelerde tanımlanmış tabloların kolon yapısını döner
 * 
 * @param {string} tableName - Tablo adı (örn: vehicle_entries, assignment_operations)
 * @returns {object} { columns, loading, error, refresh }
 */
export const useDynamicColumns = (tableName) => {
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchColumns = useCallback(async () => {
    if (!tableName) {
      setColumns([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await axios.get(`${API_URL}/table-config/`, {
        params: { table_name: tableName }
      });

      if (response.data && response.data.columns) {
        // Kolonları field adlarıyla normalize et (name -> column_name olarak)
        const normalizedColumns = response.data.columns.map(col => ({
          ...col,
          column_name: col.name, // Uyumluluk için
          column_type: col.data_type // Uyumluluk için
        }));
        setColumns(normalizedColumns);
      } else {
        setColumns([]);
      }
    } catch (err) {
      console.error(`Kolon yapısı çekilirken hata (${tableName}):`, err);
      setError(err.message);
      setColumns([]);
    } finally {
      setLoading(false);
    }
  }, [tableName]);

  useEffect(() => {
    fetchColumns();
  }, [fetchColumns]);

  return {
    columns,
    loading,
    error,
    refresh: fetchColumns
  };
};

/**
 * Dinamik tablodan görüntülenebilir kolonları döner
 */
export const useVisibleColumns = (tableName) => {
  const { columns, loading, error } = useDynamicColumns(tableName);

  const visibleColumns = columns.filter(col => col.is_visible !== false);

  return {
    columns: visibleColumns,
    loading,
    error,
    allColumns: columns
  };
};

/**
 * Kolon isimleri (display_name) ve tipi için lookup table oluşturur
 */
export const useColumnLookup = (tableName) => {
  const { columns, loading, error } = useDynamicColumns(tableName);

  // column_name -> column_type ve display_name mapping
  const lookup = {};
  columns.forEach(col => {
    lookup[col.column_name] = {
      displayName: col.display_name,
      type: col.column_type,
      isEditable: col.is_editable,
      isSearchable: col.is_searchable,
      isSortable: col.is_sortable,
      isFilterable: col.is_filterable
    };
  });

  return {
    lookup,
    loading,
    error
  };
};

export default useDynamicColumns;
