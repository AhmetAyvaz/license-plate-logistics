import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, AlertCircle } from 'lucide-react';
import { dynamicsAPI } from '../services/dynamicsService';

export default function TableManager() {
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [columns, setColumns] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modal states
  const [showColumnModal, setShowColumnModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [editingColumn, setEditingColumn] = useState(null);
  const [editingStatus, setEditingStatus] = useState(null);

  // Form states
  const [columnForm, setColumnForm] = useState({
    name: '',
    display_name: '',
    data_type: 'TEXT',
    is_required: false,
    is_visible: true,
    is_searchable: true,
    is_sortable: true,
    order: 0,
  });

  const [statusForm, setStatusForm] = useState({
    name: '',
    value: '',
    color: '#cccccc',
    text_color: '#000000',
    has_pulse: false,
    description: '',
    order: 0,
  });

  // Fetch tables on mount
  useEffect(() => {
    fetchTables();
  }, []);

  // Fetch columns and statuses when selected table changes
  useEffect(() => {
    if (selectedTable) {
      fetchColumns();
      fetchStatuses();
    }
  }, [selectedTable]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const response = await dynamicsAPI.getTables();
      setTables(response.data.results || response.data);
      if (response.data.results?.length > 0) {
        setSelectedTable(response.data.results[0].id);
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
      setError('Kolonlar yüklenemedi: ' + err.message);
    }
  };

  const fetchStatuses = async () => {
    try {
      const response = await dynamicsAPI.getTableStatuses(selectedTable);
      setStatuses(response.data || []);
    } catch (err) {
      setError('Statüler yüklenemedi: ' + err.message);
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
      setColumnForm({
        name: '',
        display_name: '',
        data_type: 'TEXT',
        is_required: false,
        is_visible: true,
        is_searchable: true,
        is_sortable: true,
        order: 0,
      });
      fetchColumns();
    } catch (err) {
      setError('Kolon eklenemedi: ' + err.message);
    }
  };

  const handleUpdateColumn = async (e) => {
    e.preventDefault();
    try {
      await dynamicsAPI.updateColumn(editingColumn.id, columnForm);
      setShowColumnModal(false);
      setEditingColumn(null);
      setColumnForm({
        name: '',
        display_name: '',
        data_type: 'TEXT',
        is_required: false,
        is_visible: true,
        is_searchable: true,
        is_sortable: true,
        order: 0,
      });
      fetchColumns();
    } catch (err) {
      setError('Kolon güncellenemedi: ' + err.message);
    }
  };

  const handleDeleteColumn = async (columnId) => {
    if (confirm('Bu kolonu silmek istediğinize emin misiniz?')) {
      try {
        await dynamicsAPI.deleteColumn(columnId);
        fetchColumns();
      } catch (err) {
        setError('Kolon silinemedi: ' + err.message);
      }
    }
  };

  const editColumn = (col) => {
    setEditingColumn(col);
    setColumnForm({
      name: col.name,
      display_name: col.display_name,
      data_type: col.data_type,
      is_required: col.is_required,
      is_visible: col.is_visible,
      is_searchable: col.is_searchable,
      is_sortable: col.is_sortable,
      order: col.order,
    });
    setShowColumnModal(true);
  };

  // Status operations
  const handleAddStatus = async (e) => {
    e.preventDefault();
    try {
      const newStatus = {
        ...statusForm,
        table: selectedTable,
      };
      await dynamicsAPI.createStatus(newStatus);
      setShowStatusModal(false);
      setStatusForm({
        name: '',
        value: '',
        color: '#cccccc',
        text_color: '#000000',
        has_pulse: false,
        description: '',
        order: 0,
      });
      fetchStatuses();
    } catch (err) {
      setError('Statü eklenemedi: ' + err.message);
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    try {
      await dynamicsAPI.updateStatus(editingStatus.id, statusForm);
      setShowStatusModal(false);
      setEditingStatus(null);
      setStatusForm({
        name: '',
        value: '',
        color: '#cccccc',
        text_color: '#000000',
        has_pulse: false,
        description: '',
        order: 0,
      });
      fetchStatuses();
    } catch (err) {
      setError('Statü güncellenemedi: ' + err.message);
    }
  };

  const handleDeleteStatus = async (statusId) => {
    if (confirm('Bu statüyü silmek istediğinize emin misiniz?')) {
      try {
        await dynamicsAPI.deleteStatus(statusId);
        fetchStatuses();
      } catch (err) {
        setError('Statü silinemedi: ' + err.message);
      }
    }
  };

  const editStatus = (status) => {
    setEditingStatus(status);
    setStatusForm({
      name: status.name,
      value: status.value,
      color: status.color,
      text_color: status.text_color,
      has_pulse: status.has_pulse,
      description: status.description,
      order: status.order,
    });
    setShowStatusModal(true);
  };

  if (loading) return <div className="p-8 text-center">Yükleniyor...</div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Tablo & Statü Yönetimi</h1>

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
      <div className="mb-6">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Columns Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Kolonlar</h2>
              <button
                onClick={() => {
                  setEditingColumn(null);
                  setColumnForm({
                    name: '',
                    display_name: '',
                    data_type: 'TEXT',
                    is_required: false,
                    is_visible: true,
                    is_searchable: true,
                    is_sortable: true,
                    order: 0,
                  });
                  setShowColumnModal(true);
                }}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg flex items-center gap-2 hover:bg-blue-600"
              >
                <Plus className="w-4 h-4" />
                Kolon Ekle
              </button>
            </div>

            <div className="space-y-3">
              {columns.map((col) => (
                <div key={col.id} className="bg-gray-100 p-4 rounded-lg flex justify-between items-center">
                  <div className="flex-1">
                    <p className="font-semibold">{col.display_name}</p>
                    <p className="text-sm text-gray-600">
                      {col.name} ({col.data_type})
                    </p>
                    <div className="flex gap-2 mt-2 text-xs">
                      {col.is_required && <span className="bg-red-200 text-red-800 px-2 py-1 rounded">Zorunlu</span>}
                      {col.is_searchable && <span className="bg-blue-200 text-blue-800 px-2 py-1 rounded">Aranabilir</span>}
                      {col.is_sortable && <span className="bg-green-200 text-green-800 px-2 py-1 rounded">Sıralanabilir</span>}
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
            </div>
          </div>

          {/* Statuses Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Statüler</h2>
              <button
                onClick={() => {
                  setEditingStatus(null);
                  setStatusForm({
                    name: '',
                    value: '',
                    color: '#cccccc',
                    text_color: '#000000',
                    has_pulse: false,
                    description: '',
                    order: 0,
                  });
                  setShowStatusModal(true);
                }}
                className="px-4 py-2 bg-green-500 text-white rounded-lg flex items-center gap-2 hover:bg-green-600"
              >
                <Plus className="w-4 h-4" />
                Statü Ekle
              </button>
            </div>

            <div className="space-y-3">
              {statuses.map((status) => (
                <div key={status.id} className="p-4 rounded-lg flex justify-between items-center" style={{ backgroundColor: status.color + '20', borderLeft: `4px solid ${status.color}` }}>
                  <div className="flex-1">
                    <p className="font-semibold" style={{ color: status.text_color }}>
                      {status.name}
                    </p>
                    <p className="text-sm text-gray-600">{status.value}</p>
                    {status.description && (
                      <p className="text-sm text-gray-500 mt-1">{status.description}</p>
                    )}
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: status.color, color: status.text_color }}>
                        Renk
                      </span>
                      {status.has_pulse && <span className="text-xs bg-yellow-200 text-yellow-800 px-2 py-1 rounded">Yanıp Sönüyor</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => editStatus(status)}
                      className="p-2 text-blue-500 hover:bg-blue-100 rounded"
                      title="Düzenle"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteStatus(status.id)}
                      className="p-2 text-red-500 hover:bg-red-100 rounded"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Column Modal */}
      {showColumnModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-96 overflow-y-auto">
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
              <input
                type="text"
                placeholder="Kolon Adı (örn: plate)"
                value={columnForm.name}
                onChange={(e) => setColumnForm({ ...columnForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
                disabled={editingColumn} // Disable name edit for existing
              />
              <input
                type="text"
                placeholder="Görüntü Adı (örn: Plaka)"
                value={columnForm.display_name}
                onChange={(e) => setColumnForm({ ...columnForm, display_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <select
                value={columnForm.data_type}
                onChange={(e) => setColumnForm({ ...columnForm, data_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option>TEXT</option>
                <option>INTEGER</option>
                <option>FLOAT</option>
                <option>DATE</option>
                <option>DATETIME</option>
                <option>BOOLEAN</option>
                <option>STATUS</option>
                <option>JSON</option>
              </select>

              <input
                type="number"
                placeholder="Sıra"
                value={columnForm.order}
                onChange={(e) => setColumnForm({ ...columnForm, order: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />

              <div className="space-y-2">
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

      {/* Status Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-96 overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h3 className="text-lg font-bold">
                {editingStatus ? 'Statüyü Düzenle' : 'Yeni Statü Ekle'}
              </h3>
              <button
                onClick={() => setShowStatusModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={editingStatus ? handleUpdateStatus : handleAddStatus} className="p-4 space-y-3">
              <input
                type="text"
                placeholder="Statü Adı (örn: Aktif)"
                value={statusForm.name}
                onChange={(e) => setStatusForm({ ...statusForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
              />
              <input
                type="text"
                placeholder="Statü Değeri (örn: active)"
                value={statusForm.value}
                onChange={(e) => setStatusForm({ ...statusForm, value: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                required
                disabled={editingStatus}
              />
              <input
                type="color"
                placeholder="Arka Plan Rengi"
                value={statusForm.color}
                onChange={(e) => setStatusForm({ ...statusForm, color: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg cursor-pointer"
                title="Arka Plan Rengi"
              />
              <input
                type="color"
                placeholder="Yazı Rengi"
                value={statusForm.text_color}
                onChange={(e) => setStatusForm({ ...statusForm, text_color: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg cursor-pointer"
                title="Yazı Rengi"
              />
              <input
                type="number"
                placeholder="Sıra"
                value={statusForm.order}
                onChange={(e) => setStatusForm({ ...statusForm, order: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
              <textarea
                placeholder="Açıklama"
                value={statusForm.description}
                onChange={(e) => setStatusForm({ ...statusForm, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows="2"
              />
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={statusForm.has_pulse}
                  onChange={(e) => setStatusForm({ ...statusForm, has_pulse: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm">Yanıp Sönme Efekti</span>
              </label>

              <button
                type="submit"
                className="w-full px-4 py-2 bg-green-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-green-600"
              >
                <Save className="w-4 h-4" />
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
