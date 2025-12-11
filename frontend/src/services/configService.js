import api from '../api';

/**
 * Veritabanından tablo yapılandırmasını getir
 * BusinessSettings'de tanımlanan kolonları döndürür
 */
export const fetchTableConfig = async (tableName) => {
  try {
    // Tablolar arasında eşleme
    const tableNameMap = {
      'vehicle_entries': 'vehicle_entries',
      'assignment_operations': 'assignment_operations',
      'loading_operations': 'loading_operations',
      'entry_table': 'vehicle_entries',
      'assignment_table': 'assignment_operations',
      'loading_table': 'loading_operations'
    };

    const backendTableName = tableNameMap[tableName] || tableName;
    
    // Tablo ve kolonlarını getir - sadece visible kolonları
    const response = await api.get(`/api/dynamics/tables/`, {
      params: { name: backendTableName }
    });

    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      const table = response.data[0];
      const columns = table.columns || [];

      // Sadece is_visible = true olan kolonları ve sıraya göre sıralı olarak döndür
      return columns
        .filter(col => col.is_visible === true)
        .sort((a, b) => a.order - b.order)
        .map(col => ({
          key: col.name,
          label: col.display_name,
          type: col.field_type || 'text',
          dataType: col.data_type,
          sortable: col.is_sortable,
          searchable: col.is_searchable,
          resizable: true,
          editable: col.is_editable,
          width: 150,
          required: col.is_required,
          order: col.order,
          visible: col.is_visible
        }));
    }

    return [];
  } catch (error) {
    console.error(`Tablo config yüklenemedi: ${tableName}`, error);
    return [];
  }
};

/**
 * Belirli bir tablo için tam yapılandırmayı getir (gizli kolonlar dahil)
 */
export const fetchTableConfigFull = async (tableName) => {
  try {
    const tableNameMap = {
      'vehicle_entries': 'vehicle_entries',
      'assignment_operations': 'assignment_operations',
      'loading_operations': 'loading_operations'
    };

    const backendTableName = tableNameMap[tableName] || tableName;
    
    const response = await api.get(`/api/dynamics/tables/`, {
      params: { name: backendTableName }
    });

    if (response.data && Array.isArray(response.data) && response.data.length > 0) {
      return response.data[0];
    }

    return null;
  } catch (error) {
    console.error(`Tablo tam config yüklenemedi: ${tableName}`, error);
    return null;
  }
};

/**
 * Tüm sayfaları yapılandırmasıyla getir
 */
export const fetchAllTablesConfig = async () => {
  try {
    const response = await api.get('/api/dynamics/tables/');

    if (response.data && Array.isArray(response.data)) {
      const config = {};

      for (const table of response.data) {
        config[table.name] = {
          id: table.id,
          name: table.name,
          display_name: table.display_name,
          description: table.description,
          columns: (table.columns || [])
            .filter(col => col.is_visible === true)
            .sort((a, b) => a.order - b.order)
            .map(col => ({
              key: col.name,
              label: col.display_name,
              type: col.field_type || 'text',
              dataType: col.data_type,
              sortable: col.is_sortable,
              searchable: col.is_searchable,
              editable: col.is_editable,
              required: col.is_required,
              order: col.order
            }))
        };
      }

      return config;
    }

    return {};
  } catch (error) {
    console.error('Tüm tablolar yüklenemedi:', error);
    return {};
  }
};

/**
 * Kolon değişikliklerine abone ol (Real-time sync)
 * BusinessSettings'de yapılan değişiklikleri dinle
 */
let columnChangeListeners = {};

export const subscribeToColumnChanges = (tableName, callback) => {
  if (!columnChangeListeners[tableName]) {
    columnChangeListeners[tableName] = [];
  }

  columnChangeListeners[tableName].push(callback);

  // Abonelikten çık fonksiyonunu döndür
  return () => {
    columnChangeListeners[tableName] = columnChangeListeners[tableName].filter(
      cb => cb !== callback
    );
  };
};

/**
 * Kolon değişikliğini tüm dinleyicilere bildir
 * Parametreler değiştirildiğinde çağırılır
 */
export const notifyColumnChange = (tableName = null) => {
  if (tableName) {
    // Belirli bir tablo için bildiriş
    if (columnChangeListeners[tableName]) {
      columnChangeListeners[tableName].forEach(callback => {
        try {
          callback();
        } catch (err) {
          console.error('Callback hatası:', err);
        }
      });
    }
  } else {
    // Tüm tablolar için bildiriş
    Object.keys(columnChangeListeners).forEach(table => {
      if (columnChangeListeners[table]) {
        columnChangeListeners[table].forEach(callback => {
          try {
            callback();
          } catch (err) {
            console.error('Callback hatası:', err);
          }
        });
      }
    });
  }
};

export default {
  fetchTableConfig,
  fetchTableConfigFull,
  fetchAllTablesConfig,
  subscribeToColumnChanges,
  notifyColumnChange
};
