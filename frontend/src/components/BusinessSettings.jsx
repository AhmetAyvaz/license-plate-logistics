import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, AlertCircle, ChevronDown, Eye, EyeOff, History } from 'lucide-react';
import axios from 'axios';
import configService from '../services/configService';

const API_URL = 'http://localhost:8000/api/dynamics';

export default function BusinessSettings() {
  // Sayfa ve kolon yönetimi
  const [pages, setPages] = useState([]);
  const [selectedPageId, setSelectedPageId] = useState(null);
  const [selectedPage, setSelectedPage] = useState(null);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Modal ve form durumları
  const [editingColumnId, setEditingColumnId] = useState(null);
  const [editingData, setEditingData] = useState({});
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [showAddColumnModal, setShowAddColumnModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  
  // Yeni kolon formu state'i
  const [newColumnForm, setNewColumnForm] = useState({
    name: '',
    display_name: '',
    data_type: 'TEXT',
    field_type: 'text',
    is_visible: true,
    is_editable: true,
    is_searchable: true,
    is_sortable: true
  });

  // SuperAdmin kontrolü
  useEffect(() => {
    checkSuperAdminStatus();
  }, []);

  const checkSuperAdminStatus = () => {
    try {
      const userStr = localStorage.getItem('user');
      if (!userStr) {
        setIsSuperAdmin(false);
        return;
      }

      const user = JSON.parse(userStr);
      // Kullanıcı SuperAdmin mi?
      const isSuperUser = user.is_super_admin === true || user.is_superuser === true;
      setIsSuperAdmin(isSuperUser);
    } catch (err) {
      console.error('SuperAdmin kontrol hatası:', err);
      setIsSuperAdmin(false);
    }
  };

  // Sayfaları yükle
  useEffect(() => {
    fetchPages();
  }, []);

  const fetchPages = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await axios.get(`${API_URL}/tables/`);
      setPages(response.data);
    } catch (err) {
      setError('Sayfalar yüklenemedi: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Sayfa seçildiğinde kolonları yükle
  useEffect(() => {
    if (selectedPageId) {
      fetchColumnsForPage(selectedPageId);
    }
  }, [selectedPageId]);

  const fetchColumnsForPage = async (tableId) => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/tables/${tableId}/`);
      setSelectedPage(response.data);
      setColumns(response.data.columns || []);
      setError('');
    } catch (err) {
      setError('Kolonlar yüklenemedi: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Kolon görünürlüğü aç/kapat
  const toggleColumnVisibility = async (columnId, currentVisibility) => {
    if (!isSuperAdmin) {
      setError('Parametreleri değiştirmek için SuperAdmin olmanız gerekir');
      return;
    }

    try {
      const response = await axios.patch(
        `${API_URL}/columns/${columnId}/toggle_visibility/`,
        { is_visible: !currentVisibility }
      );

      // Kolonları yeniden yükle
      if (selectedPageId) {
        fetchColumnsForPage(selectedPageId);
      }

      setSuccessMessage('Kolon görünürlüğü başarıyla değiştirildi');
      setTimeout(() => setSuccessMessage(''), 3000);

      // Diğer sayfalara bildir
      configService.notifyColumnChange();
    } catch (err) {
      setError('Görünürlük değiştirilemedi: ' + err.message);
    }
  };

  // Kolon düzenlemeye başla
  const startEditColumn = (column) => {
    if (!isSuperAdmin) {
      setError('Parametreleri değiştirmek için SuperAdmin olmanız gerekir');
      return;
    }
    setEditingColumnId(column.id);
    setEditingData({ ...column });
  };

  // Kolon özelliklerini güncelle
  const saveColumnEdit = async (columnId) => {
    if (!isSuperAdmin) {
      setError('Parametreleri değiştirmek için SuperAdmin olmanız gerekir');
      return;
    }

    try {
      await axios.patch(`${API_URL}/columns/${columnId}/`, editingData);
      
      // Kolonları yeniden yükle
      if (selectedPageId) {
        fetchColumnsForPage(selectedPageId);
      }

      setEditingColumnId(null);
      setSuccessMessage('Kolon başarıyla güncellendi');
      setTimeout(() => setSuccessMessage(''), 3000);

      // Diğer sayfalara bildir
      configService.notifyColumnChange();
    } catch (err) {
      setError('Kolon güncellenemedi: ' + err.message);
    }
  };

  // Yeni kolon ekle
  const addNewColumn = async () => {
    if (!isSuperAdmin) {
      setError('Parametreleri değiştirmek için SuperAdmin olmanız gerekir');
      return;
    }

    if (!newColumnForm.name || !newColumnForm.display_name) {
      setError('Kolon adı ve görüntü adı gereklidir');
      return;
    }

    if (!selectedPageId) {
      setError('Lütfen bir sayfa seçiniz');
      return;
    }

    try {
      const response = await axios.post(
        `${API_URL}/tables/${selectedPageId}/columns/`,
        {
          ...newColumnForm,
          order: (columns.length || 0) + 1
        }
      );

      // Listeyi güncelle
      setColumns([...columns, response.data]);
      
      // Formu sıfırla
      setNewColumnForm({
        name: '',
        display_name: '',
        data_type: 'TEXT',
        field_type: 'text',
        is_visible: true,
        is_editable: true,
        is_searchable: true,
        is_sortable: true
      });

      setShowAddColumnModal(false);
      setSuccessMessage('Yeni kolon başarıyla oluşturuldu');
      setTimeout(() => setSuccessMessage(''), 3000);

      // Diğer sayfalara bildir
      configService.notifyColumnChange();
    } catch (err) {
      setError('Kolon eklenemedi: ' + err.message);
    }
  };

  // Kolon sil (veritabanından tamamen)
  const deleteColumn = async (columnId) => {
    if (!isSuperAdmin) {
      setError('Parametreleri değiştirmek için SuperAdmin olmanız gerekir');
      return;
    }

    if (!window.confirm('Bu kolon tamamen silinecek ve tüm veriler kaybolacak. Emin misiniz?')) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/columns/${columnId}/`);

      // Kolonları yeniden yükle
      if (selectedPageId) {
        fetchColumnsForPage(selectedPageId);
      }

      setSuccessMessage('Kolon başarıyla silindi');
      setTimeout(() => setSuccessMessage(''), 3000);

      // Diğer sayfalara bildir
      configService.notifyColumnChange();
    } catch (err) {
      setError('Kolon silinemedi: ' + err.message);
    }
  };

  // Audit loglarını yükle
  const fetchAuditLogs = async () => {
    if (!isSuperAdmin) {
      setError('Sadece SuperAdmin audit loglarını görebilir');
      return;
    }

    try {
      const params = selectedPageId ? { table_id: selectedPageId } : {};
      const response = await axios.get(`${API_URL}/audit-logs/`, { params });
      setAuditLogs(response.data.results || response.data);
      setShowAuditLog(true);
    } catch (err) {
      setError('Audit logları yüklenemedi: ' + err.message);
    }
  };

  if (loading && !selectedPage) {
    return <div className="flex justify-center items-center h-96"><p>Yükleniyor...</p></div>;
  }

  if (!isSuperAdmin) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-red-800">Erişim Reddedildi</h3>
            <p className="text-red-700 mt-1">
              Parametreleri değiştirmek için SuperAdmin yetkilerine ihtiyacınız vardır.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Başlık */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Sayfa Parametreleri</h1>
        <button
          onClick={fetchAuditLogs}
          className="flex gap-2 items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
        >
          <History size={18} />
          Tarihçe
        </button>
      </div>

      {/* Hata Mesajı */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-800">Hata</p>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Başarı Mesajı */}
      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex gap-3">
          <div className="w-4 h-4 rounded-full bg-green-600 mt-0.5" />
          <p className="text-green-700">{successMessage}</p>
        </div>
      )}

      {/* Sayfa Seçimi */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Sayfa Seçiniz
        </label>
        <select
          value={selectedPageId || ''}
          onChange={(e) => setSelectedPageId(e.target.value ? parseInt(e.target.value) : null)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">-- Bir sayfa seçin --</option>
          {pages.map((page) => (
            <option key={page.id} value={page.id}>
              {page.display_name}
            </option>
          ))}
        </select>
      </div>

      {/* Seçili Sayfa İçeriği */}
      {selectedPage && (
        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{selectedPage.display_name}</h2>
            {selectedPage.description && (
              <p className="text-gray-600 text-sm mt-1">{selectedPage.description}</p>
            )}
          </div>

          {/* Kolonlar Tablosu */}
          <div className="overflow-x-auto">
            <div className="flex justify-between items-center mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-lg font-semibold text-gray-800">Kolon Yönetimi</h3>
              <button
                onClick={() => setShowAddColumnModal(true)}
                disabled={!isSuperAdmin || !selectedPageId}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
                  isSuperAdmin && selectedPageId
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Plus size={18} /> Kolon Ekle
              </button>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Kolon Adı</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Türü</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Zorunlu</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Düzenlenebilir</th>
                  <th className="px-4 py-2 text-left font-semibold text-gray-700">Sıra</th>
                  <th className="px-4 py-2 text-center font-semibold text-gray-700">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {columns
                  .sort((a, b) => a.order - b.order)
                  .map((column) => (
                    <tr key={column.id} className={`border-b ${!column.is_visible ? 'bg-gray-50' : ''}`}>
                      {editingColumnId === column.id ? (
                        // Düzenleme Modu
                        <>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={editingData.display_name}
                              onChange={(e) =>
                                setEditingData({ ...editingData, display_name: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-gray-300 rounded"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <select
                              value={editingData.data_type}
                              onChange={(e) =>
                                setEditingData({ ...editingData, data_type: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-gray-300 rounded"
                            >
                              <option value="TEXT">Metin</option>
                              <option value="INTEGER">Sayı</option>
                              <option value="FLOAT">Ondalık</option>
                              <option value="DATE">Tarih</option>
                              <option value="DATETIME">Tarih Saat</option>
                              <option value="BOOLEAN">Evet/Hayır</option>
                              <option value="STATUS">Statü</option>
                              <option value="DROPDOWN">Açılır Liste</option>
                            </select>
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="checkbox"
                              checked={editingData.is_required}
                              onChange={(e) =>
                                setEditingData({ ...editingData, is_required: e.target.checked })
                              }
                              className="rounded"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="checkbox"
                              checked={editingData.is_editable}
                              onChange={(e) =>
                                setEditingData({ ...editingData, is_editable: e.target.checked })
                              }
                              className="rounded"
                            />
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="number"
                              value={editingData.order}
                              onChange={(e) =>
                                setEditingData({ ...editingData, order: parseInt(e.target.value) })
                              }
                              className="w-20 px-2 py-1 border border-gray-300 rounded"
                            />
                          </td>
                          <td className="px-4 py-2 text-center flex gap-2 justify-center">
                            <button
                              onClick={() => saveColumnEdit(column.id)}
                              className="p-1 bg-green-500 text-white rounded hover:bg-green-600"
                              title="Kaydet"
                            >
                              <Save size={16} />
                            </button>
                            <button
                              onClick={() => setEditingColumnId(null)}
                              className="p-1 bg-gray-500 text-white rounded hover:bg-gray-600"
                              title="İptal"
                            >
                              <X size={16} />
                            </button>
                          </td>
                        </>
                      ) : (
                        // Görüntüleme Modu
                        <>
                          <td className="px-4 py-2 font-medium text-gray-900">
                            {column.display_name}
                            <span className="text-gray-500 text-xs ml-1">({column.name})</span>
                            {!column.is_visible && <span className="text-red-600 ml-2 font-bold">[GİZLİ]</span>}
                          </td>
                          <td className="px-4 py-2 text-gray-600">{column.data_type}</td>
                          <td className="px-4 py-2">
                            {column.is_required ? '✓' : ''}
                          </td>
                          <td className="px-4 py-2">
                            {column.is_editable ? '✓' : '✗'}
                          </td>
                          <td className="px-4 py-2 text-gray-600">{column.order}</td>
                          <td className="px-4 py-2">
                            <div className="flex gap-2 justify-center">
                              <button
                                onClick={() => toggleColumnVisibility(column.id, column.is_visible)}
                                className={`p-1 rounded ${
                                  column.is_visible
                                    ? 'bg-blue-500 text-white hover:bg-blue-600'
                                    : 'bg-gray-400 text-white hover:bg-gray-500'
                                }`}
                                title={column.is_visible ? 'Gizle' : 'Göster'}
                              >
                                {column.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                              </button>
                              <button
                                onClick={() => startEditColumn(column)}
                                className="p-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                                title="Düzenle"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => deleteColumn(column.id)}
                                className="p-1 bg-red-500 text-white rounded hover:bg-red-600"
                                title="Sil"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {columns.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              Bu sayfa için henüz kolon tanımlanmamış
            </div>
          )}
        </div>
      )}

      {/* Kolon Ekle Modal */}
      {showAddColumnModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-white">Yeni Kolon Ekle</h2>
              <button
                onClick={() => setShowAddColumnModal(false)}
                className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
              {/* Kolon Adı */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kolon Adı *</label>
                <input
                  type="text"
                  value={newColumnForm.name}
                  onChange={(e) => setNewColumnForm({ ...newColumnForm, name: e.target.value })}
                  placeholder="Örn: full_weight"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Görüntü Adı */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Görüntü Adı *</label>
                <input
                  type="text"
                  value={newColumnForm.display_name}
                  onChange={(e) => setNewColumnForm({ ...newColumnForm, display_name: e.target.value })}
                  placeholder="Örn: Dolu Ağırlık"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Veri Tipi */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Veri Tipi</label>
                <select
                  value={newColumnForm.data_type}
                  onChange={(e) => setNewColumnForm({ ...newColumnForm, data_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="TEXT">Metin (VARCHAR)</option>
                  <option value="INTEGER">Tam Sayı (INT)</option>
                  <option value="FLOAT">Ondalık Sayı (FLOAT)</option>
                  <option value="DATE">Tarih (DATE)</option>
                  <option value="DATETIME">Tarih Saat (DATETIME)</option>
                  <option value="BOOLEAN">Evet/Hayır (BOOLEAN)</option>
                  <option value="STATUS">Statü</option>
                  <option value="DROPDOWN">Açılır Liste (Lookup)</option>
                  <option value="JSON">JSON</option>
                </select>
              </div>

              {/* Alan Tipi */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alan Tipi</label>
                <select
                  value={newColumnForm.field_type}
                  onChange={(e) => setNewColumnForm({ ...newColumnForm, field_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="text">Metin</option>
                  <option value="number">Sayı</option>
                  <option value="date">Tarih</option>
                  <option value="dropdown">Açılır Liste</option>
                  <option value="checkbox">Kontrol Kutusu</option>
                  <option value="button">Buton</option>
                </select>
              </div>

              {/* Kontrol Kutuları */}
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newColumnForm.is_visible}
                    onChange={(e) => setNewColumnForm({ ...newColumnForm, is_visible: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Görünür</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newColumnForm.is_editable}
                    onChange={(e) => setNewColumnForm({ ...newColumnForm, is_editable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Düzenlenebilir</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newColumnForm.is_searchable}
                    onChange={(e) => setNewColumnForm({ ...newColumnForm, is_searchable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Aranabilir</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newColumnForm.is_sortable}
                    onChange={(e) => setNewColumnForm({ ...newColumnForm, is_sortable: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm text-gray-700">Sıralanabilir</span>
                </label>
              </div>
            </div>

            <div className="bg-gray-50 p-6 flex justify-end gap-3 border-t">
              <button
                onClick={() => setShowAddColumnModal(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                İptal
              </button>
              <button
                onClick={addNewColumn}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
              >
                <Plus size={18} /> Kolon Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Modal */}
      {showAuditLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full max-h-96 overflow-auto">
            <div className="sticky top-0 bg-gray-100 p-4 flex justify-between items-center border-b">
              <h3 className="text-lg font-semibold">Parametrelendirme Tarihçesi</h3>
              <button
                onClick={() => setShowAuditLog(false)}
                className="text-gray-600 hover:text-gray-900"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-4">
              {auditLogs.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Henüz işlem kaydı yok</p>
              ) : (
                <div className="space-y-3">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="border rounded-lg p-3 bg-gray-50">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-gray-900">{log.action}</p>
                          {log.column_display_name && (
                            <p className="text-sm text-gray-600">
                              Kolon: <span className="font-medium">{log.column_display_name}</span>
                            </p>
                          )}
                          <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                        </div>
                        <div className="text-right text-xs text-gray-500">
                          <p>{new Date(log.created_at).toLocaleString('tr-TR')}</p>
                          <p className="mt-1 font-medium">{log.performed_by}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
