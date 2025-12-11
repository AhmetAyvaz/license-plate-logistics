import React, { useState, useEffect } from 'react';
import { Shield, Edit, Trash2, Eye, EyeOff, X, Info, Check } from 'lucide-react';
import DataTable from './common/DataTable';
import Button from './common/Button';
import ViewSettings from './common/ViewSettings';
import DynamicActionButtons from './common/DynamicActionButtons';
import { useDynamicColumns } from '../hooks/useDynamicColumns';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';
import { userService } from '../services/userService';
import { roleService } from '../services/roleService';

const AVAILABLE_PERMISSIONS_MAP = {
    'view_dashboard': 'Dashboard Görüntüleme',
    'manage_entry': 'Sisteme Giriş İşlemleri',
    'manage_assignment': 'Atama İşlemleri',
    'manage_loading': 'Yükleme İşlemleri',
    'view_whitelist': 'Beyaz Liste Görüntüleme',
    'manage_whitelist': 'Beyaz Liste Yönetimi',
    'view_reports': 'Raporları Görüntüleme',
    'manage_users': 'Kullanıcı Yönetimi',
    'manage_roles': 'Rol Yönetimi',
    'manage_settings': 'Sistem Ayarları'
};

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showPassword, setShowPassword] = useState(false);

    const [visiblePasswords, setVisiblePasswords] = useState(new Set());

    const [formData, setFormData] = useState({
        username: '',
        first_name: '',
        last_name: '',
        phone: '',
        email: '',
        role: '',
        password: '',
        is_active: true
    });
    const [editingId, setEditingId] = useState(null);
    const [showViewSettings, setShowViewSettings] = useState(false);
    const [visibleColumns, setVisibleColumns] = useState({});

    // Dinamik kolonları API'den çek
    const { columns: dynamicCols, loading: colsLoading } = useDynamicColumns('user_management');

    // Fallback olarak default kolonları kullan
    const allColumns = colsLoading 
        ? DEFAULT_TABLE_CONFIGS['user_table'].filter(c => c.visible).sort((a, b) => a.order - b.order)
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
            const [usersData, rolesData] = await Promise.all([
                userService.getAll(),
                roleService.getAll()
            ]);
            setUsers(usersData);
            setRoles(rolesData);
        } catch (error) {
            console.error("Error fetching data:", error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const actionButtons = [
        { icon: Info, label: 'Detaylar', variant: 'secondary', action: 'Details' },
        { icon: Eye, label: 'Göster', variant: 'warning', action: 'ShowPassword' },
        { icon: Edit, label: 'Güncelle', variant: 'primary', action: 'Edit' },
        { icon: Trash2, label: 'Sil', variant: 'danger', action: 'Delete' },
    ];

    const handleAction = async (action, record) => {
        if (action === 'Delete') {
            if (window.confirm(`${record.username} kullanıcısını silmek istediğinize emin misiniz?`)) {
                try {
                    await userService.delete(record.id);
                    fetchData();
                } catch (error) {
                    alert("Silme işlemi başarısız.");
                }
            }
        } else if (action === 'Edit') {
            setEditingId(record.id);
            setFormData({
                username: record.username,
                first_name: record.first_name,
                last_name: record.last_name,
                phone: record.phone || '',
                email: record.email,
                role: record.role || '',
                password: '',
                is_active: record.is_active
            });
            setIsModalOpen(true);
            setShowPassword(false);
        } else if (action === 'ShowPassword') {
            setVisiblePasswords(prev => {
                const newSet = new Set(prev);
                if (newSet.has(record.id)) {
                    newSet.delete(record.id);
                } else {
                    newSet.add(record.id);
                }
                return newSet;
            });
        } else if (action === 'Details') {
            setSelectedUser(record);
            setIsDetailsModalOpen(true);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                const dataToSend = { ...formData };
                if (!dataToSend.password) delete dataToSend.password;
                await userService.update(editingId, dataToSend);
            } else {
                await userService.create(formData);
            }
            setIsModalOpen(false);
            setEditingId(null);
            setFormData({ username: '', first_name: '', last_name: '', phone: '', email: '', role: '', password: '', is_active: true });
            fetchData();
        } catch (error) {
            console.error("Save error:", error);
            alert("Kaydetme sırasında hata oluştu. Kullanıcı adı benzersiz olmalıdır.");
        }
    };

    const customRenderers = {
        role_name: (record) => (
            <span className="flex items-center gap-2">
                <Shield size={16} className="text-blue-500" />
                {record.role_name || '-'}
            </span>
        ),
        password_display: (record) => (
            <span className={`font-mono ${visiblePasswords.has(record.id) ? 'text-red-500 text-xs font-bold' : 'text-gray-400'}`}>
                {visiblePasswords.has(record.id) ? '(ENCRYPTED)' : '********'}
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

    const getRolePermissions = () => {
        if (!selectedUser) return [];
        const role = roles.find(r => r.id === selectedUser.role);
        return role ? (role.permissions || []) : [];
    };

    return (
        <>
            <DataTable
                data={users}
                columns={columns}
                title="Kullanıcı Yönetimi"
                actionButtons={actionButtons}
                customRenderers={customRenderers}
                onAction={handleAction}
                onNewRecordClick={() => {
                    setEditingId(null);
                    setFormData({ username: '', first_name: '', last_name: '', phone: '', email: '', role: '', password: '', is_active: true });
                    setIsModalOpen(true);
                    setShowPassword(false);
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
                tableName="user_management"
            />

            {/* Details Modal */}
            {isDetailsModalOpen && selectedUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-lg">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                    {selectedUser.first_name?.[0]}{selectedUser.last_name?.[0]}
                                </div>
                                <h3 className="text-xl font-bold text-gray-900">
                                    {selectedUser.first_name} {selectedUser.last_name}
                                </h3>
                            </div>
                            <button onClick={() => setIsDetailsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Kullanıcı Adı</h4>
                                    <p className="font-medium text-gray-900">{selectedUser.username}</p>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase">E-posta</h4>
                                    <p className="font-medium text-gray-900">{selectedUser.email}</p>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Telefon</h4>
                                    <p className="font-medium text-gray-900">{selectedUser.phone || '-'}</p>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Rol</h4>
                                    <div className="flex items-center gap-1.5 font-medium text-blue-600">
                                        <Shield size={14} />
                                        {selectedUser.role_name}
                                    </div>
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <h4 className="text-sm font-semibold text-gray-800 mb-2">Rol Yetkileri</h4>
                                <ul className="space-y-1 bg-gray-50 p-3 rounded-xl max-h-48 overflow-y-auto custom-scrollbar">
                                    {getRolePermissions().map(perm => (
                                        <li key={perm} className="flex items-center gap-2 text-sm text-gray-600">
                                            <Check size={12} className="text-green-500" />
                                            {AVAILABLE_PERMISSIONS_MAP[perm] || perm}
                                        </li>
                                    ))}
                                    {getRolePermissions().length === 0 && (
                                        <li className="text-gray-400 italic text-sm">Yetki bulunamadı.</li>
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
                    <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b pb-4 mb-4">
                            <h3 className="text-xl font-bold text-gray-900">{editingId ? 'Kullanıcı Güncelle' : 'Yeni Kullanıcı'}</h3>
                            <button onClick={() => setIsModalOpen(false)}><X size={24} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Kullanıcı Adı</label>
                                <input type="text" required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })}
                                />
                            </div>
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                                <select className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="">Seçiniz</option>
                                    {roles.map(role => (
                                        <option key={role.id} value={role.id}>{role.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ad</label>
                                <input type="text" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.first_name} onChange={e => setFormData({ ...formData, first_name: e.target.value })}
                                />
                            </div>
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Soyad</label>
                                <input type="text" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.last_name} onChange={e => setFormData({ ...formData, last_name: e.target.value })}
                                />
                            </div>
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
                                <input type="tel" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <div className="col-span-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">E-posta</label>
                                <input type="email" className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Şifre {editingId && '(Değiştirmek için doldurun)'}</label>
                                <div className="relative">
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 pr-12"
                                        value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        required={!editingId}
                                    />
                                    <button
                                        type="button"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-blue-600"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>
                            <div className="col-span-2 flex justify-end gap-3 mt-4 pt-4 border-t">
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
