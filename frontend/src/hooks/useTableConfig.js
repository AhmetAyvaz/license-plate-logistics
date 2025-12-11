import { useState, useEffect } from 'react';
import configService from '../services/configService';

/**
 * Hook - Tablo yapılandırmasını dinamik olarak yükle ve izle
 * BusinessSettings'deki değişiklikleri otomatik olarak günceller
 * 
 * @param {string} tableName - Tablo adı (vehicle_entries, assignment_operations, vb)
 * @param {array} defaultColumns - Eğer veritabanından alamazsa kullan
 * @returns {object} { columns, loading, error }
 */
export const useTableConfig = (tableName, defaultColumns = []) => {
  const [columns, setColumns] = useState(defaultColumns);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!tableName) {
      setLoading(false);
      return;
    }

    const loadConfig = async () => {
      try {
        setLoading(true);
        setError(null);

        // Veritabanından dinamik kolon yapılandırmasını yükle
        const dynamicColumns = await configService.fetchTableConfig(tableName);

        if (dynamicColumns && dynamicColumns.length > 0) {
          // Veritabanından gelen kolonları kullan
          setColumns(dynamicColumns);
        } else if (defaultColumns && defaultColumns.length > 0) {
          // Fallback - eğer veritabanında yoksa default kullan
          setColumns(defaultColumns);
        }
      } catch (err) {
        setError(err.message);
        // Fallback - error durumunda default
        if (defaultColumns && defaultColumns.length > 0) {
          setColumns(defaultColumns);
        }
      } finally {
        setLoading(false);
      }
    };

    loadConfig();

    // BusinessSettings'deki değişiklikleri dinle
    const unsubscribe = configService.subscribeToColumnChanges(tableName, () => {
      loadConfig();
    });

    // Cleanup
    return unsubscribe;
  }, [tableName, defaultColumns]);

  return { columns, loading, error };
};

export default useTableConfig;
