import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, AlertCircle, ChevronDown } from 'lucide-react';
import { dynamicsAPI } from '../services/dynamicsService';
import configService from '../services/configService';

export default function BusinessSettings() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [columns, setColumns] = useState([]);
  const [lookupTables, setLookupTables] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedSection, setExpandedSection] = useState('columns');

  // Modal states
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [showLookupModal, setShowLookupModal] = useState(false);
  const [showLookupValueModal, setShowLookupValueModal] = useState(false);
  const [editingColumn, setEditingColumn] = useState(null);
  const [editingLookup, setEditingLookup] = useState(null);
  const [selectedLookupTable, setSelectedLookupTable] = useState(null);

  // Form states
  const [columnForm, setColumnForm] = useState({
    name: '',
    display_name: '',
    data_type: 'TEXT',
    field_type: 'text',
    is_required: false,
    is_visible: true,
    is_editable: true,
    is_searchable: true,
    is_sortable: true,
    order: 0,
    lookup_table: null,
    button_action: '',
    button_label: '',
    button_color: '',
  });

  const [lookupForm, setLookupForm] = useState({
    name: '',
    display_name: '',
    description: '',
  });

  const [lookupValueForm, setLookupValueForm] = useState({
    value: '',
    label: '',
    code: '',
    color: '#cccccc',
    order: 0,
  });

  // Fetch tables on mount
  useEffect(() => {
    fetchTables();
  }, []);

  // Fetch columns and lookup tables when selected table changes
  useEffect(() => {
    if (selectedTable) {
      fetchColumns();
      fetchLookupTables();
    }
  }, [selectedTable]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const response = await dynamicsAPI.getTables();
      setTables(response.data.results || response.data);
      if (response.data.results?.length > 0 || response.data.length > 0) {
        const firstTable = response.data.results?.[0] || response.data[0];
        setSelectedTable(firstTable.id);
      }
    } catch (err) {
      setError('Tablolar yüklenemedi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchColumns = async () => {
    try {
      const response = await dynamicsAPI.getTableColumns(selectedTable);
      setColumns(response.data || []);
    } catch (err) {
      console.error('Kolonlar yüklenemedi:', err);
      setColumns([]);
    }
  };

  const fetchLookupTables = async () => {
    try {
      const response = await dynamicsAPI.getTables();
      const currentTable = response.data.results?.find(t => t.id === selectedTable) || 
                          response.data.find(t => t.id === selectedTable);
      setLookupTables(currentTable?.lookup_tables || []);
    } catch (err) {
      console.error('Lookup tablolar yüklenemedi:', err);
      setLookupTables([]);
    }
  };

  // Column operations
  const handleAddColumn = async (e) => {
    e.preventDefault();
    try {
      const newColumn = {
        ...columnForm,
        table: selectedTable,
      };
      await dynamicsAPI.createColumn(newColumn);
      setShowColumnModal(false);
      resetColumnForm();
      fetchColumns();
      
      // Notify all operation pages to refresh their columns
      configService.notifyColumnChange('entry_table');
      configService.notifyColumnChange('assignment_table');
      configService.notifyColumnChange('loading_table');
      
      setError(''); // Hata mesajını temizle
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 
                          (typeof err.response?.data === 'object' 
                            ? JSON.stringify(err.response.data) 
                            : err.message);
      setError('Kolon eklenemedi: ' + errorMessage);
    }
  };

  const handleUpdateColumn = async (e) => {
    e.preventDefault();
    try {
      await dynamicsAPI.updateColumn(editingColumn.id, columnForm);
      setShowColumnModal(false);
      setEditingColumn(null);
      resetColumnForm();
      fetchColumns();
      
      // Notify all operation pages to refresh their columns
      configService.notifyColumnChange('entry_table');
      configService.notifyColumnChange('assignment_table');
      configService.notifyColumnChange('loading_table');
      
      setError(''); // Hata mesajını temizle
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 
                          (typeof err.response?.data === 'object' 
                            ? JSON.stringify(err.response.data) 
                            : err.message);
      setError('Kolon güncellenemedi: ' + errorMessage);
    }
  };

  const handleDeleteColumn = async (columnId) => {
    if (confirm('Bu kolonu silmek istediğinize emin misiniz?')) {
      try {
        await dynamicsAPI.deleteColumn(columnId);
        fetchColumns();
        
        // Notify all operation pages to refresh their columns
        configService.notifyColumnChange('entry_table');
        configService.notifyColumnChange('assignment_table');
        configService.notifyColumnChange('loading_table');
        
        setError(''); // Hata mesajını temizle
      } catch (err) {
        const errorMessage = err.response?.data?.detail || 
                            (typeof err.response?.data === 'object' 
                              ? JSON.stringify(err.response.data) 
                              : err.message);
        setError('Kolon silinemedi: ' + errorMessage);
      }
    }
  };

  const editColumn = (col) => {
    setEditingColumn(col);
    setColumnForm({
      name: col.name,
      display_name: col.display_name,
      data_type: col.data_type,
      field_type: col.field_type,
      is_required: col.is_required,
      is_visible: col.is_visible,
      is_editable: col.is_editable,
      is_searchable: col.is_searchable,
      is_sortable: col.is_sortable,
      order: col.order,
      lookup_table: col.lookup_table?.id || null,
      button_action: col.button_action || '',
      button_label: col.button_label || '',
      button_color: col.button_color || '',
    });
    setShowColumnModal(true);
  };

  const resetColumnForm = () => {
    setColumnForm({
      name: '',
      display_name: '',
      data_type: 'TEXT',
      field_type: 'text',
      is_required: false,
      is_visible: true,
      is_editable: true,
      is_searchable: true,
      is_sortable: true,
      order: 0,
      lookup_table: null,
      button_action: '',
      button_label: '',
      button_color: '',
    });
  };

  // Lookup operations
  const handleAddLookup = async (e) => {
    e.preventDefault();
    try {
      const newLookup = {
        ...lookupForm,
        table: selectedTable,
      };
      await dynamicsAPI.createLookupTable(newLookup);
      setShowLookupModal(false);
      setLookupForm({ name: '', display_name: '', description: '' });
      fetchLookupTables();
    } catch (err) {
      setError('Lookup tablosu eklenemedi: ' + err.message);
    }
  };

  const handleDeleteLookup = async (lookupId) => {
    if (confirm('Bu lookup tablosunu silmek istediğinize emin misiniz?')) {
      try {
        await dynamicsAPI.deleteLookupTable(lookupId);
        fetchLookupTables();
        if (selectedLookupTable?.id === lookupId) {
          setSelectedLookupTable(null);
        }
        setError('');
      } catch (err) {
        const errorMessage = err.response?.data?.detail || 
                            (typeof err.response?.data === 'object' 
                              ? JSON.stringify(err.response.data) 
                              : err.message);
        setError('Lookup tablosu silinemedi: ' + errorMessage);
      }
    }
  };

  const handleAddLookupValue = async (e) => {
    e.preventDefault();
    try {
      const newValue = {
        ...lookupValueForm,
        lookup_table: selectedLookupTable.id,
      };
      await dynamicsAPI.createLookupValue(newValue);
      setShowLookupValueModal(false);
      setLookupValueForm({ value: '', label: '', code: '', color: '#cccccc', order: 0 });
      fetchLookupTables();
    } catch (err) {
      setError('Lookup değeri eklenemedi: ' + err.message);
    }
  };

  const handleDeleteLookupValue = async (valueId) => {
    if (confirm('Bu değeri silmek istediğinize emin misiniz?')) {
      try {
        await dynamicsAPI.deleteLookupValue(valueId);
        fetchLookupTables();
      } catch (err) {
        setError('Lookup değeri silinemedi: ' + err.message);
      }
    }
  };

  if (loading) return <div className="p-8 text-center">Yükleniyor...</div>;

  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold mb-6">İşletme Ayarları</h1>

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded flex items-start gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Hata</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Table Selection */}
      <div className="mb-6 bg-white rounded-lg shadow p-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tablo Seçin
        </label>
        <select
          value={selectedTable || ''}
          onChange={(e) => setSelectedTable(parseInt(e.target.value))}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tablo Seçiniz</option>
          {tables.map((table) => (
            <option key={table.id} value={table.id}>
              {table.display_name}
            </option>
          ))}
        </select>
      </div>

      {selectedTable && (
        <div className="space-y-6">
          {/* Columns Section */}
          <div className="bg-white rounded-lg shadow">
            <button
              onClick={() => setExpandedSection(expandedSection === 'columns' ? null : 'columns')}
              className="w-full px-6 py-4 flex justify-between items-center border-b hover:bg-gray-50"
            >
              <h2 className="text-xl font-bold">Tablo Kolonları</h2>
              <ChevronDown className={`w-5 h-5 transition-transform ${expandedSection === 'columns' ? 'rotate-180' : ''}`} />
            </button>

            {expandedSection === 'columns' && (
              <div className="p-6">
                <button
                  onClick={() => {
                    setEditingColumn(null);
                    resetColumnForm();
                    setShowColumnModal(true);
                  }}
                  className="mb-4 px-4 py-2 bg-blue-500 text-white rounded-lg flex items-center gap-2 hover:bg-blue-600"
                >
                  <Plus className="w-4 h-4" />
                  Kolon Ekle
                </button>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {columns.map((col) => (
                    <div key={col.id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-start border border-gray-200">
                      <div className="flex-1">
                        <p className="font-semibold">{col.display_name}</p>
                        <p className="text-sm text-gray-600">{col.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Tip: {col.data_type} | Alan: {col.field_type}
                        </p>
                        <div className="flex gap-2 mt-2 flex-wrap">
                          {col.is_required && <span className="text-xs bg-red-200 text-red-800 px-2 py-1 rounded">Zorunlu</span>}
                          {col.is_searchable && <span className="text-xs bg-blue-200 text-blue-800 px-2 py-1 rounded">Aranabilir</span>}
                          {col.is_sortable && <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">Sıralanabilir</span>}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => editColumn(col)}
                          className="p-2 text-blue-500 hover:bg-blue-100 rounded"
                          title="Düzenle"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteColumn(col.id)}
                          className="p-2 text-red-500 hover:bg-red-100 rounded"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {columns.length === 0 && (
                    <p className="text-center text-gray-500 py-4">Henüz kolon eklenmedi</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Lookup Tables Section */}
          <div className="bg-white rounded-lg shadow">
            <button
              onClick={() => setExpandedSection(expandedSection === 'lookups' ? null : 'lookups')}
              className="w-full px-6 py-4 flex justify-between items-center border-b hover:bg-gray-50"
            >
              <h2 className="text-xl font-bold">Dropdown Listeleri</h2>
              <ChevronDown className={`w-5 h-5 transition-transform ${expandedSection === 'lookups' ? 'rotate-180' : ''}`} />
            </button>

            {expandedSection === 'lookups' && (
              <div className="p-6">
                <button
                  onClick={() => {
                    setEditingLookup(null);
                    setLookupForm({ name: '', display_name: '', description: '' });
                    setShowLookupModal(true);
                  }}
                  className="mb-4 px-4 py-2 bg-green-500 text-white rounded-lg flex items-center gap-2 hover:bg-green-600"
                >
                  <Plus className="w-4 h-4" />
                  Dropdown Listesi Ekle
                </button>

                <div className="space-y-4">
                  {lookupTables.map((lookup) => (
                    <div key={lookup.id} className="bg-gray-50 rounded-lg border border-gray-200">
                      <div className="p-4 flex justify-between items-start cursor-pointer hover:bg-gray-100">
                        <div className="flex-1">
                          <p className="font-semibold">{lookup.display_name}</p>
                          <p className="text-sm text-gray-600">{lookup.name}</p>
                          {lookup.description && (
                            <p className="text-xs text-gray-500 mt-1">{lookup.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedLookupTable(selectedLookupTable?.id === lookup.id ? null : lookup)}
                            className="p-2 text-blue-500 hover:bg-blue-100 rounded"
                            title="Değerler"
                          >
                            <ChevronDown className={`w-4 h-4 transition-transform ${selectedLookupTable?.id === lookup.id ? 'rotate-180' : ''}`} />
                          </button>
                          <button
                            onClick={() => handleDeleteLookup(lookup.id)}
                            className="p-2 text-red-500 hover:bg-red-100 rounded"
                            title="Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {selectedLookupTable?.id === lookup.id && (
                        <div className="bg-white border-t p-4">
                          <button
                            onClick={() => {
                              setSelectedLookupTable(lookup);
                              setLookupValueForm({ value: '', label: '', code: '', color: '#cccccc', order: 0 });
                              setShowLookupValueModal(true);
                            }}
                            className="mb-3 px-3 py-2 bg-blue-400 text-white text-sm rounded flex items-center gap-2 hover:bg-blue-500"
                          >
                            <Plus className="w-3 h-3" />
                            Değer Ekle
                          </button>

                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {lookup.values?.map((val) => (
                              <div key={val.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                                <div className="flex items-center gap-2 flex-1">
                                  {val.color && (
                                    <div
                                      className="w-4 h-4 rounded"
                                      style={{ backgroundColor: val.color }}
                                    />
                                  )}
                                  <span className="font-medium">{val.label}</span>
                                  <span className="text-xs text-gray-500">({val.value})</span>
                                </div>
                                <button
                                  onClick={() => handleDeleteLookupValue(val.id)}
                                  className="p-1 text-red-500 hover:bg-red-100 rounded"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            {!lookup.values?.length && (
                              <p className="text-center text-gray-500 py-2 text-xs">Değer eklenmedi</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {lookupTables.length === 0 && (
                    <p className="text-center text-gray-500 py-4">Henüz dropdown listesi eklenmedi</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Column Modal */}
      {showColumnModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h3 className="text-lg font-bold">
                {editingColumn ? 'Kolonu Düzenle' : 'Yeni Kolon Ekle'}
              </h3>
              <button
                onClick={() => setShowColumnModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={editingColumn ? handleUpdateColumn : handleAddColumn} className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Kolon Adı (örn: plate)"
                  value={columnForm.name}
                  onChange={(e) => setColumnForm({ ...columnForm, name: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  required
                  disabled={editingColumn}
                />
                <input
                  type="text"
                  placeholder="Görüntü Adı (örn: Plaka)"
                  value={columnForm.display_name}
                  onChange={(e) => setColumnForm({ ...columnForm, display_name: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={columnForm.data_type}
                  onChange={(e) => setColumnForm({ ...columnForm, data_type: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option>TEXT</option>
                  <option>INTEGER</option>
                  <option>FLOAT</option>
                  <option>DATE</option>
                  <option>DATETIME</option>
                  <option>BOOLEAN</option>
                  <option>STATUS</option>
                  <option>DROPDOWN</option>
                  <option>JSON</option>
                </select>
                <select
                  value={columnForm.field_type}
                  onChange={(e) => setColumnForm({ ...columnForm, field_type: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="text">Metin</option>
                  <option value="number">Sayı</option>
                  <option value="date">Tarih</option>
                  <option value="dropdown">Açılır Liste</option>
                  <option value="checkbox">Kontrol Kutusu</option>
                  <option value="button">Buton</option>
                </select>
              </div>

              {columnForm.field_type === 'dropdown' && (
                <select
                  value={columnForm.lookup_table || ''}
                  onChange={(e) => setColumnForm({ ...columnForm, lookup_table: e.target.value ? parseInt(e.target.value) : null })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">Lookup Tablosu Seçin</option>
                  {lookupTables.map((lt) => (
                    <option key={lt.id} value={lt.id}>
                      {lt.display_name}
                    </option>
                  ))}
                </select>
              )}

              {columnForm.field_type === 'button' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Buton Etiketi"
                    value={columnForm.button_label}
                    onChange={(e) => setColumnForm({ ...columnForm, button_label: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                  <select
                    value={columnForm.button_action}
                    onChange={(e) => setColumnForm({ ...columnForm, button_action: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="">Aksiyon Seçin</option>
                    <option value="delete">Sil</option>
                    <option value="edit">Düzenle</option>
                    <option value="view">Görüntüle</option>
                  </select>
                </div>
              )}

              <input
                type="number"
                placeholder="Sıra"
                value={columnForm.order}
                onChange={(e) => setColumnForm({ ...columnForm, order: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />

              <div className="space-y-2 bg-gray-50 p-3 rounded-lg">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={columnForm.is_required}
                    onChange={(e) => setColumnForm({ ...columnForm, is_required: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Zorunlu</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={columnForm.is_visible}
                    onChange={(e) => setColumnForm({ ...columnForm, is_visible: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Görünür</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={columnForm.is_editable}
                    onChange={(e) => setColumnForm({ ...columnForm, is_editable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Seçilebilir (Kullanıcı Düzenleyebilir)</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={columnForm.is_searchable}
                    onChange={(e) => setColumnForm({ ...columnForm, is_searchable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Aranabilir</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={columnForm.is_sortable}
                    onChange={(e) => setColumnForm({ ...columnForm, is_sortable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Sıralanabilir</span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-600"
              >
                <Save className="w-4 h-4" />
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lookup Modal */}
      {showLookupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="border-b p-4 flex justify-between items-center">
              <h3 className="text-lg font-bold">Dropdown Listesi Ekle</h3>
              <button
                onClick={() => setShowLookupModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddLookup} className="p-4 space-y-3">
              <input
                type="text"
                placeholder="Adı (örn: depot)"
                value={lookupForm.name}
                onChange={(e) => setLookupForm({ ...lookupForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <input
                type="text"
                placeholder="Görüntü Adı (örn: Depo)"
                value={lookupForm.display_name}
                onChange={(e) => setLookupForm({ ...lookupForm, display_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <textarea
                placeholder="Açıklama (isteğe bağlı)"
                value={lookupForm.description}
                onChange={(e) => setLookupForm({ ...lookupForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows="2"
              />

              <button
                type="submit"
                className="w-full px-4 py-2 bg-green-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-green-600"
              >
                <Save className="w-4 h-4" />
                Oluştur
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lookup Value Modal */}
      {showLookupValueModal && selectedLookupTable && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="border-b p-4 flex justify-between items-center">
              <h3 className="text-lg font-bold">Değer Ekle</h3>
              <button
                onClick={() => setShowLookupValueModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddLookupValue} className="p-4 space-y-3">
              <input
                type="text"
                placeholder="Değer (örn: depot1)"
                value={lookupValueForm.value}
                onChange={(e) => setLookupValueForm({ ...lookupValueForm, value: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <input
                type="text"
                placeholder="Etiket (örn: Depo 1)"
                value={lookupValueForm.label}
                onChange={(e) => setLookupValueForm({ ...lookupValueForm, label: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <input
                type="text"
                placeholder="Kod (isteğe bağlı)"
                value={lookupValueForm.code}
                onChange={(e) => setLookupValueForm({ ...lookupValueForm, code: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={lookupValueForm.color}
                  onChange={(e) => setLookupValueForm({ ...lookupValueForm, color: e.target.value })}
                  className="w-12 h-10 border border-gray-300 rounded-lg cursor-pointer"
                  title="Renk Seç"
                />
                <span className="text-sm text-gray-600">Renk (isteğe bağlı)</span>
              </div>
              <input
                type="number"
                placeholder="Sıra"
                value={lookupValueForm.order}
                onChange={(e) => setLookupValueForm({ ...lookupValueForm, order: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />

              <button
                type="submit"
                className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-600"
              >
                <Save className="w-4 h-4" />
                Ekle
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
