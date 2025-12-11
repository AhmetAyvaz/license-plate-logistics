import React, { useState, useEffect } from 'react';
import { Shield, Edit, Trash2, Check, X, Info } from 'lucide-react';
import DataTable from './common/DataTable';
import Button from './common/Button';
import ViewSettings from './common/ViewSettings';
import DynamicActionButtons from './common/DynamicActionButtons';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import { roleService } from '../services/roleService';
import { userService } from '../services/userService';

const AVAILABLE_PERMISSIONS = [
    { key: 'view_dashboard', label: 'Dashboard Görüntüleme' },
    { key: 'manage_entry', label: 'Sisteme Giriş İşlemleri (Ekle/Sil/Düzenle)' },
    { key: 'manage_assignment', label: 'Atama İşlemleri (Depo Atama)' },
    { key: 'manage_loading', label: 'Yükleme İşlemleri (Yükleme Tamamlama)' },
    { key: 'view_whitelist', label: 'Beyaz Liste Görüntüleme' },
    { key: 'manage_whitelist', label: 'Beyaz Liste Yönetimi (Ekle/Sil/Düzenle)' },
    { key: 'view_reports', label: 'Raporları Görüntülem' },
    { key: 'manage_users', label: 'Kullanıcı Yönetimi' },
    { key: 'manage_roles', label: 'Rol Yönetimi' },
    { key: 'manage_settings', label: 'Sistem Ayarları' },
];

export default function RoleManagement() {
    const [roles, setRoles] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        permissions: [],
        messaging_permissions: {}
    });
    const [editingId, setEditingId] = useState(null);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});
    const [allUsers, setAllUsers] = useState([]);

    // Dinamik kolonları API'den çek
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('role_management');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['role_table'].filter(c => c.visible).sort((a, b) => a.order - b.order)
        : dynamicCols
            .filter(col => col.is_visible !== false)
            .map(col => ({
                key: col.name || col.column_name,
                label: col.display_name,
                visible: true,
                order: col.order
            }))
            .sort((a, b) => a.order - b.order);

    // View settings'e göre kolonları filter et
    const configColumns = allColumns.filter(col => {
        if (Object.keys(visibleColumns).length === 0) {
            return true;
        }
        return visibleColumns[col.key] !== false;
    });

    const fetchData = async () => {
        try {
            const [rolesData, usersData] = await Promise.all([
                roleService.getAll(),
                userService.getAll()
            ]);
            setRoles(rolesData);
            setAllUsers(usersData);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const actionButtons = [
        { icon: Info, label: 'Detaylar', variant: 'secondary', action: 'Details' },
        { icon: Edit, label: 'Düzenle', variant: 'primary', action: 'Edit' },
        { icon: Trash2, label: 'Sil', variant: 'danger', action: 'Delete' },
    ];

    const handleAction = async (action, record) => {
        if (action === 'Delete') {
            if (window.confirm(`${record.name} rolünü silmek istediğinize emin misiniz?`)) {
                try {
                    await roleService.delete(record.id);
                    fetchData();
                } catch (error) {
                    alert("Silme işlemi başarısız.");
                }
            }
        } else if (action === 'Edit') {
            setEditingId(record.id);
            setFormData({
                name: record.name,
                description: record.description,
                permissions: Array.isArray(record.permissions) ? record.permissions : []
            });
            setIsModalOpen(true);
        } else if (action === 'Details') {
            setSelectedRole(record);
            setIsDetailsModalOpen(true);
        }
    };

    const togglePermission = (key) => {
        setFormData(prev => {
            const current = prev.permissions;
            if (current.includes(key)) {
                return { ...prev, permissions: current.filter(k => k !== key) };
            } else {
                return { ...prev, permissions: [...current, key] };
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                await roleService.update(editingId, formData);
            } else {
                await roleService.create(formData);
            }
            setIsModalOpen(false);
            setEditingId(null);
            setFormData({ name: '', description: '', permissions: [] });
            fetchData();
        } catch (error) {
            console.error("Save error:", error);
            alert("Kaydetme sırasında hata oluştu.");
        }
    };

    const customRenderers = {
        name: (record) => (
            <span className="font-semibold text-gray-700 flex items-center gap-2">
                <Shield size={16} className="text-blue-600" />
                {record.name}
            </span>
        ),
        permissions_count: (record) => (
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">
                {Array.isArray(record.permissions) ? record.permissions.length : 0} Yetki
            </span>
        ),
        işlemler: (record) => {
            const işlemlerColumn = configColumns.find(col => col.key === 'işlemler' || col.key === 'actions');
            if (işlemlerColumn && işlemlerColumn.button_color) {
                return <DynamicActionButtons 
                    buttons={işlemlerColumn.button_color} 
                    record={record} 
                    onAction={handleAction} 
                />;
            }
            return null;
        }
    };

    const columns = configColumns.filter(c => c.visible !== false).sort((a, b) => a.order - b.order);

    // Helper to get permission label
    const getPermissionLabel = (key) => {
        const perm = AVAILABLE_PERMISSIONS.find(p => p.key === key);
        return perm ? perm.label : key;
    };

    return (
        <>
            <DataTable
                data={roles}
                columns={columns}
                title="Rol Yönetimi"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
                onNewRecordClick={() => {
                    setEditingId(null);
                    setFormData({ name: '', description: '', permissions: [] });
                    setIsModalOpen(true);
                }}
                onSettingsClick={() => setShowViewSettings(true)}
                onExportPdf={() => alert('PDF İndir')}
                onExportExcel={() => alert('Excel İndir')}
            />

            <ViewSettings
                isOpen={showViewSettings}
                onClose={() => setShowViewSettings(false)}
                columns={allColumns}
                onColumnVisibilityChange={setVisibleColumns}
                tableName="role_management"
            />

            {/* Details Modal */}
            {isDetailsModalOpen && selectedRole && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-lg">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                                <Shield className="text-blue-600" />
                                {selectedRole.name} Detayları
                            </h3>
                            <button onClick={() => setIsDetailsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500 uppercase">Açıklama</h4>
                                <p className="text-gray-900">{selectedRole.description || '-'}</p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-500 uppercase mb-2">Sahip Olunan Yetkiler ({selectedRole.permissions?.length || 0})</h4>
                                <ul className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                    {(selectedRole.permissions || []).map(permKey => (
                                        <li key={permKey} className="flex items-center gap-2 text-sm text-gray-700 bg-gray-50 p-2 rounded-lg border border-gray-100">
                                            <Check size={14} className="text-green-500" />
                                            {getPermissionLabel(permKey)}
                                        </li>
                                    ))}
                                    {(!selectedRole.permissions || selectedRole.permissions.length === 0) && (
                                        <li className="text-gray-400 italic text-sm">Hiçbir yetki tanımlanmamış.</li>
                                    )}
                                </ul>
                            </div>
                        </div>
                        <div className="mt-6 flex justify-end">
                            <Button onClick={() => setIsDetailsModalOpen(false)} variant="primary">Kapat</Button>
                        </div>
                    </div>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900">{editingId ? 'Rol Düzenle' : 'Yeni Rol'}</h3>
                            <button onClick={() => setIsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                <div className="col-span-1">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Rol Adı</label>
                                    <input type="text" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                        value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                                    <input type="text" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                        value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-bold text-gray-800 mb-2 uppercase tracking-wide">Erişim Yetkileri</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {AVAILABLE_PERMISSIONS.map(perm => {
                                        const isSelected = formData.permissions.includes(perm.key);
                                        return (
                                            <div
                                                key={perm.key}
                                                className={`flex items-center p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
                                                onClick={() => togglePermission(perm.key)}
                                            >
                                                <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${isSelected ? 'bg-blue-500 border-blue-500' : 'bg-white border-gray-300'}`}>
                                                    {isSelected && <Check size={14} className="text-white" />}
                                                </div>
                                                <span className={`text-sm font-medium ${isSelected ? 'text-blue-700' : 'text-gray-600'}`}>{perm.label}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Mesajlaşma İzinleri */}
                            <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                <label className="block text-sm font-bold text-gray-800 mb-3 uppercase tracking-wide">Mesajlaşma İzinleri</label>
                                <p className="text-xs text-gray-600 mb-3">Bu rol üyeleri kimleriyle mesajlaşabilir? Boş bırakırsa herkesel mesajlaşabilir.</p>
                                
                                <div className="space-y-3 max-h-64 overflow-y-auto">
                                    {allUsers.map(user => (
                                        <label key={user.id} className="flex items-center p-2 bg-white border border-gray-200 rounded-lg hover:bg-blue-50 cursor-pointer transition">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    formData.messaging_permissions && 
                                                    formData.messaging_permissions[formData.name] &&
                                                    formData.messaging_permissions[formData.name].includes(user.id)
                                                }
                                                onChange={(e) => {
                                                    const perms = { ...formData.messaging_permissions };
                                                    if (!perms[formData.name]) {
                                                        perms[formData.name] = [];
                                                    }
                                                    if (e.target.checked) {
                                                        if (!perms[formData.name].includes(user.id)) {
                                                            perms[formData.name].push(user.id);
                                                        }
                                                    } else {
                                                        perms[formData.name] = perms[formData.name].filter(id => id !== user.id);
                                                    }
                                                    setFormData({ ...formData, messaging_permissions: perms });
                                                }}
                                                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                                            />
                                            <span className="ml-2 text-sm text-gray-700 font-medium">
                                                {user.first_name} {user.last_name} ({user.username})
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                                <Button type="button" onClick={() => setIsModalOpen(false)} variant="ghost">İptal</Button>
                                <Button type="submit" variant="primary">Kaydet</Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}

