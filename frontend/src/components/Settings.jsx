import React, { useState, useEffect } from 'react';
import { Save, Factory, Palette, ListChecks, Zap, ArrowUp, ArrowDown, FilePlus, Layout, Trash2, Plus, Settings as SettingsIcon } from 'lucide-react';
import api from '../api';
import { useTableConfig } from '../hooks/useTableConfig';
import { DEFAULT_TABLE_CONFIGS } from '../constants/tableDefaults';

export default function Settings() {
    const [activeTab, setActiveTab] = useState('general');
    const [generalSettings, setGeneralSettings] = useState({
        company_name: 'PLAKA OTOMASYON A.Ş.',
        db_type: 'PostgreSQL'
    });

    // Column Settings State
    const [selectedTable, setSelectedTable] = useState('entry_table');
    const { columns: currentColumns, setColumns: setCurrentColumns, saveConfig } = useTableConfig(selectedTable, DEFAULT_TABLE_CONFIGS[selectedTable]);

    // Pages Settings State
    const [pages, setPages] = useState([]);
    const [selectedPageId, setSelectedPageId] = useState(null); // For Designer

    // Modal States
    const [showAddPageModal, setShowAddPageModal] = useState(false);
    const [newPageTitle, setNewPageTitle] = useState('');
    const [newPageId, setNewPageId] = useState('');

    const [showAddComponentModal, setShowAddComponentModal] = useState(false);
    const [componentType, setComponentType] = useState('header'); // header, table, button, input
    const [componentConfig, setComponentConfig] = useState({});

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const [genRes, pagesRes] = await Promise.all([
                    api.get('parameters/general_settings/'),
                    api.get('parameters/page_configs/')
                ]);

                if (genRes.data && genRes.data.value) {
                    setGeneralSettings(genRes.data.value);
                }
                if (pagesRes.data && pagesRes.data.value) {
                    setPages(pagesRes.data.value);
                }
            } catch (error) {
                console.log("Settings not found, using defaults");
            }
        };
        fetchSettings();
    }, []);

    const savePages = async (newPages) => {
        try {
            console.log("Saving pages:", newPages);
            // First try to update
            try {
                await api.put('parameters/page_configs/', {
                    key: 'page_configs',
                    value: newPages,
                    description: 'Dynamic Page Configurations'
                });
                console.log("Pages updated via PUT");
            } catch (error) {
                // If not found (404), create new
                if (error.response && error.response.status === 404) {
                    await api.post('parameters/', {
                        key: 'page_configs',
                        value: newPages,
                        description: 'Dynamic Page Configurations'
                    });
                    console.log("Pages created via POST");
                } else {
                    throw error; // Re-throw other errors
                }
            }
        } catch (error) {
            console.error("Error saving pages:", error);
            alert("Sayfa ayarları kaydedilemedi: " + (error.response?.data?.detail || error.message));
        }
    };

    const handleAddPage = (title, id) => {
        const newPage = { id, title, components: [] };
        const newPages = [...pages, newPage];
        setPages(newPages);
        savePages(newPages);
    };

    const handleDeletePage = (id) => {
        if (confirm('Bu sayfayı silmek istediğinize emin misiniz?')) {
            const newPages = pages.filter(p => p.id !== id);
            setPages(newPages);
            savePages(newPages);
            if (selectedPageId === id) setSelectedPageId(null);
        }
    };

    const handleAddComponent = (pageId, component) => {
        const newPages = pages.map(p => {
            if (p.id === pageId) {
                return { ...p, components: [...(p.components || []), component] };
            }
            return p;
        });
        setPages(newPages);
        savePages(newPages);
    };

    const handleRemoveComponent = (pageId, index) => {
        const newPages = pages.map(p => {
            if (p.id === pageId) {
                const newComps = [...(p.components || [])];
                newComps.splice(index, 1);
                return { ...p, components: newComps };
            }
            return p;
        });
        setPages(newPages);
        savePages(newPages);
    };

    const handleAddPageSubmit = () => {
        if (newPageTitle && newPageId) {
            handleAddPage(newPageTitle, newPageId);
            setShowAddPageModal(false);
            setNewPageTitle('');
            setNewPageId('');
        } else {
            alert('Lütfen başlık ve ID giriniz.');
        }
    };

    const handleAddComponentSubmit = () => {
        if (!selectedPageId) return;

        let newComponent = { type: componentType, ...componentConfig };

        // Validation
        if (componentType === 'header' && !componentConfig.text) {
            alert('Başlık metni giriniz.');
            return;
        }
        if (componentType === 'table' && (!componentConfig.tableId || !componentConfig.title)) {
            alert('Tablo ID ve Başlık giriniz.');
            return;
        }
        if (componentType === 'button' && !componentConfig.label) {
            alert('Buton metni giriniz.');
            return;
        }
        if (componentType === 'input' && !componentConfig.label) {
            alert('Input etiketi giriniz.');
            return;
        }

        handleAddComponent(selectedPageId, newComponent);
        setShowAddComponentModal(false);
        setComponentConfig({});
    };

    const openAddComponentModal = (type) => {
        setComponentType(type);
        setComponentConfig({});
        setShowAddComponentModal(true);
    };

    const handleSave = async () => {
        try {
            if (activeTab === 'general') {
                try {
                    await api.put('parameters/general_settings/', {
                        key: 'general_settings',
                        value: generalSettings,
                        description: 'General System Settings'
                    });
                } catch (e) {
                    await api.post('parameters/', {
                        key: 'general_settings',
                        value: generalSettings,
                        description: 'General System Settings'
                    });
                }
                alert('Genel ayarlar kaydedildi.');
            } else if (activeTab === 'columns') {
                const success = await saveConfig(currentColumns);
                if (success) alert('Tablo ayarları kaydedildi.');
                else alert('Tablo ayarları kaydedilirken hata oluştu.');
            } else if (activeTab === 'pages_manage' || activeTab === 'pages_design') {
                await savePages(pages);
                alert('Sayfa ayarları kaydedildi.');
            }
        } catch (error) {
            console.error("Save error:", error);
            alert('Kaydetme hatası.');
        }
    };

    const handleColumnToggle = (index) => {
        const newCols = [...currentColumns];
        newCols[index].visible = !newCols[index].visible;
        setCurrentColumns(newCols);
    };

    const moveColumn = (index, direction) => {
        const newCols = [...currentColumns];
        if (direction === 'up' && index > 0) {
            [newCols[index], newCols[index - 1]] = [newCols[index - 1], newCols[index]];
        } else if (direction === 'down' && index < newCols.length - 1) {
            [newCols[index], newCols[index + 1]] = [newCols[index + 1], newCols[index]];
        }
        setCurrentColumns(newCols);
    };

    const tabs = [
        { id: 'general', label: 'Genel Ayarlar', icon: Factory },
        { id: 'pages_manage', label: 'Sayfa Yönetimi', icon: FilePlus },
        { id: 'pages_design', label: 'Sayfa Tasarımı', icon: Layout },
        { id: 'columns', label: 'Tablo & Kolon Yapısı', icon: ListChecks },
    ];

    const renderContent = () => {
        switch (activeTab) {
            case 'general':
                return (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 space-y-4">
                        <h3 className="text-lg font-bold text-gray-800">İşletme Bilgileri</h3>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Firma Adı</label>
                            <input
                                type="text"
                                value={generalSettings.company_name}
                                onChange={(e) => setGeneralSettings({ ...generalSettings, company_name: e.target.value })}
                                className="w-full p-2 border rounded-lg mt-1"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Veri Tabanı Tipi</label>
                            <select
                                value={generalSettings.db_type}
                                onChange={(e) => setGeneralSettings({ ...generalSettings, db_type: e.target.value })}
                                className="w-full p-2 border rounded-lg mt-1"
                            >
                                <option>PostgreSQL</option>
                                <option>MySQL</option>
                                <option>MSSQL</option>
                            </select>
                        </div>

                        {/* DB Connection Fields */}
                        <div className="grid grid-cols-2 gap-4 pt-2">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Host</label>
                                <input type="text" placeholder="localhost" className="w-full p-2 border rounded-lg mt-1"
                                    value={generalSettings.db_host || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, db_host: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Port</label>
                                <input type="text" placeholder="5432" className="w-full p-2 border rounded-lg mt-1"
                                    value={generalSettings.db_port || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, db_port: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Kullanıcı Adı</label>
                                <input type="text" className="w-full p-2 border rounded-lg mt-1"
                                    value={generalSettings.db_user || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, db_user: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Şifre</label>
                                <input type="password" className="w-full p-2 border rounded-lg mt-1"
                                    value={generalSettings.db_pass || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, db_pass: e.target.value })} />
                            </div>
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700">Veri Tabanı Adı</label>
                                <input type="text" className="w-full p-2 border rounded-lg mt-1"
                                    value={generalSettings.db_name || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, db_name: e.target.value })} />
                            </div>
                        </div>

                        <div className="border-t border-gray-100 pt-4">
                            <h3 className="text-lg font-bold text-gray-800 mb-2">Arayüz Metin Özelleştirme</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Sidebar Başlığı</label>
                                    <input type="text" placeholder="PLAKA OTOMASYON" className="w-full p-2 border rounded-lg mt-1"
                                        value={generalSettings.ui_sidebar_title || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, ui_sidebar_title: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Giriş Buton Metni</label>
                                    <input type="text" placeholder="Giriş Yap" className="w-full p-2 border rounded-lg mt-1"
                                        value={generalSettings.ui_login_btn || ''} onChange={(e) => setGeneralSettings({ ...generalSettings, ui_login_btn: e.target.value })} />
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'pages_manage':
                return (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">Sayfa Yönetimi</h3>
                            <button
                                onClick={() => setShowAddPageModal(true)}
                                className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm"
                            >
                                <Plus size={16} />
                                Yeni Sayfa Ekle
                            </button>
                        </div>

                        {/* Add Page Modal */}
                        {showAddPageModal && (
                            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                                <div className="bg-white p-6 rounded-xl w-96 shadow-2xl">
                                    <h3 className="text-lg font-bold mb-4">Yeni Sayfa Ekle</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Sayfa Başlığı</label>
                                            <input
                                                type="text"
                                                value={newPageTitle}
                                                onChange={(e) => setNewPageTitle(e.target.value)}
                                                className="w-full p-2 border rounded-lg mt-1"
                                                placeholder="Örn: Operasyon Paneli"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Sayfa ID (URL)</label>
                                            <input
                                                type="text"
                                                value={newPageId}
                                                onChange={(e) => setNewPageId(e.target.value)}
                                                className="w-full p-2 border rounded-lg mt-1"
                                                placeholder="Örn: operasyon-paneli"
                                            />
                                        </div>
                                        <div className="flex justify-end gap-2 mt-4">
                                            <button onClick={() => setShowAddPageModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">İptal</button>
                                            <button onClick={handleAddPageSubmit} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Ekle</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4">
                            {pages.map(page => (
                                <div key={page.id} className="p-4 border rounded-lg bg-gray-50 flex justify-between items-center">
                                    <div>
                                        <h4 className="font-bold text-gray-800">{page.title}</h4>
                                        <p className="text-xs text-gray-500">ID: {page.id} | Path: /custom/{page.id}</p>
                                    </div>
                                    <button
                                        onClick={() => handleDeletePage(page.id)}
                                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Sayfayı Sil"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))}
                            {pages.length === 0 && (
                                <p className="text-gray-500 text-center py-8">Henüz hiç özel sayfa oluşturulmadı.</p>
                            )}
                        </div>
                    </div>
                );
            case 'pages_design':
                return (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">Sayfa Tasarımı</h3>
                            <select
                                value={selectedPageId || ''}
                                onChange={(e) => setSelectedPageId(e.target.value)}
                                className="p-2 border rounded-lg bg-gray-50 font-medium min-w-[200px]"
                            >
                                <option value="">Sayfa Seçiniz...</option>
                                {pages.map(p => (
                                    <option key={p.id} value={p.id}>{p.title}</option>
                                ))}
                            </select>
                        </div>

                        {/* Add Component Modal */}
                        {showAddComponentModal && (
                            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                                <div className="bg-white p-6 rounded-xl w-96 shadow-2xl">
                                    <h3 className="text-lg font-bold mb-4">Bileşen Ekle: {componentType.toUpperCase()}</h3>
                                    <div className="space-y-3">
                                        {componentType === 'header' && (
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700">Başlık Metni</label>
                                                <input
                                                    type="text"
                                                    value={componentConfig.text || ''}
                                                    onChange={(e) => setComponentConfig({ ...componentConfig, text: e.target.value })}
                                                    className="w-full p-2 border rounded-lg mt-1"
                                                />
                                            </div>
                                        )}
                                        {componentType === 'table' && (
                                            <>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Tablo ID</label>
                                                    <select
                                                        value={componentConfig.tableId || ''}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, tableId: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    >
                                                        <option value="">Seçiniz...</option>
                                                        <option value="entry_table">Giriş Tablosu</option>
                                                        <option value="assignment_table">Atama Tablosu</option>
                                                        <option value="loading_table">Yükleme Tablosu</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Tablo Başlığı</label>
                                                    <input
                                                        type="text"
                                                        value={componentConfig.title || ''}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, title: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    />
                                                </div>
                                            </>
                                        )}
                                        {componentType === 'button' && (
                                            <>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Buton Metni</label>
                                                    <input
                                                        type="text"
                                                        value={componentConfig.label || ''}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, label: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Aksiyon</label>
                                                    <select
                                                        value={componentConfig.action || 'alert'}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, action: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    >
                                                        <option value="alert">Uyarı Göster</option>
                                                        <option value="refresh">Sayfayı Yenile</option>
                                                    </select>
                                                </div>
                                            </>
                                        )}
                                        {componentType === 'input' && (
                                            <>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Etiket</label>
                                                    <input
                                                        type="text"
                                                        value={componentConfig.label || ''}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, label: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Tip</label>
                                                    <select
                                                        value={componentConfig.inputType || 'text'}
                                                        onChange={(e) => setComponentConfig({ ...componentConfig, inputType: e.target.value })}
                                                        className="w-full p-2 border rounded-lg mt-1"
                                                    >
                                                        <option value="text">Metin</option>
                                                        <option value="number">Sayı</option>
                                                        <option value="date">Tarih</option>
                                                    </select>
                                                </div>
                                            </>
                                        )}

                                        <div className="flex justify-end gap-2 mt-4">
                                            <button onClick={() => setShowAddComponentModal(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">İptal</button>
                                            <button onClick={handleAddComponentSubmit} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Ekle</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {selectedPageId ? (
                            <div className="grid grid-cols-12 gap-6">
                                {/* Toolbox */}
                                <div className="col-span-3 space-y-3">
                                    <h4 className="font-semibold text-gray-700 mb-2">Bileşenler</h4>
                                    <button
                                        onClick={() => openAddComponentModal('header')}
                                        className="w-full p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
                                    >
                                        <Layout size={16} /> Başlık (Header)
                                    </button>
                                    <button
                                        onClick={() => openAddComponentModal('table')}
                                        className="w-full p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
                                    >
                                        <ListChecks size={16} /> Tablo
                                    </button>
                                    <button
                                        onClick={() => openAddComponentModal('button')}
                                        className="w-full p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
                                    >
                                        <Zap size={16} /> Buton
                                    </button>
                                    <button
                                        onClick={() => openAddComponentModal('input')}
                                        className="w-full p-3 bg-gray-50 hover:bg-blue-50 border border-gray-200 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
                                    >
                                        <SettingsIcon size={16} /> Input Alanı
                                    </button>
                                </div>

                                {/* Canvas */}
                                <div className="col-span-9 bg-gray-50 rounded-xl border border-gray-200 min-h-[400px] p-4">
                                    <h4 className="font-semibold text-gray-700 mb-4">Sayfa Önizleme (Canvas)</h4>
                                    <div className="space-y-4">
                                        {pages.find(p => p.id === selectedPageId)?.components?.map((comp, index) => (
                                            <div key={index} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm relative group">
                                                <button
                                                    onClick={() => handleRemoveComponent(selectedPageId, index)}
                                                    className="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    title="Bileşeni Sil"
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                                {comp.type === 'header' && <h2 className="text-xl font-bold text-gray-800 border-b pb-2">{comp.text}</h2>}
                                                {comp.type === 'table' && (
                                                    <div className="h-24 bg-gray-100 rounded flex items-center justify-center text-gray-500">
                                                        Tablo: {comp.title} ({comp.tableId})
                                                    </div>
                                                )}
                                                {comp.type === 'button' && (
                                                    <button className="bg-blue-600 text-white px-4 py-2 rounded-lg">{comp.label}</button>
                                                )}
                                                {comp.type === 'input' && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700">{comp.label}</label>
                                                        <input type="text" className="w-full p-2 border rounded-lg mt-1" disabled placeholder="Önizleme..." />
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {(!pages.find(p => p.id === selectedPageId)?.components?.length) && (
                                            <div className="text-center py-12 text-gray-400 border-2 border-dashed border-gray-200 rounded-lg">
                                                Bileşen eklemek için sol menüyü kullanın.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                                Lütfen düzenlemek için yukarıdan bir sayfa seçiniz.
                            </div>
                        )}
                    </div>
                );
            case 'columns':
                return (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 space-y-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800">Tablo & Kolon Yapısı</h3>
                            <select
                                value={selectedTable}
                                onChange={(e) => setSelectedTable(e.target.value)}
                                className="p-2 border rounded-lg bg-gray-50 font-medium"
                            >
                                <option value="entry_table">Sisteme Giriş Tablosu</option>
                                <option value="assignment_table">Atama İşlemleri Tablosu</option>
                                <option value="loading_table">Yükleme İşlemleri Tablosu</option>
                                <option value="plate_report">Plaka Bazlı Rapor</option>
                                <option value="user_report">Kullanıcı Bazlı Rapor</option>
                                <option value="daily_report">Günlük Operasyon Raporu</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            {currentColumns.map((col, index) => (
                                <div key={col.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="checkbox"
                                            checked={col.visible}
                                            onChange={() => handleColumnToggle(index)}
                                            className="h-5 w-5 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <span className={`font-medium ${!col.visible && 'text-gray-400 line-through'}`}>{col.label}</span>
                                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">({col.key})</span>
                                    </div>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={() => moveColumn(index, 'up')}
                                            disabled={index === 0}
                                            className="p-1.5 hover:bg-white rounded-md disabled:opacity-30 transition-colors"
                                        >
                                            <ArrowUp size={16} />
                                        </button>
                                        <button
                                            onClick={() => moveColumn(index, 'down')}
                                            disabled={index === currentColumns.length - 1}
                                            className="p-1.5 hover:bg-white rounded-md disabled:opacity-30 transition-colors"
                                        >
                                            <ArrowDown size={16} />
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (window.confirm(`${col.label} kolonunu silmek istediğinize emin misiniz?`)) {
                                                    const newCols = currentColumns.filter((_, i) => i !== index);
                                                    setCurrentColumns(newCols);
                                                }
                                            }}
                                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                            title="Kolonu Sil"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Add New Column Section */}
                        <div className="mt-4 pt-4 border-t border-gray-100">
                            <h4 className="text-sm font-bold text-gray-700 mb-2">Yeni Kolon Ekle</h4>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    placeholder="Kolon Başlığı (Örn: Sürücü Adı)"
                                    className="flex-1 p-2 border rounded-lg text-sm"
                                    id="newColLabel"
                                />
                                <input
                                    type="text"
                                    placeholder="Anahtar (Örn: driver_name)"
                                    className="flex-1 p-2 border rounded-lg text-sm"
                                    id="newColKey"
                                />
                                <button
                                    onClick={() => {
                                        const label = document.getElementById('newColLabel').value;
                                        const key = document.getElementById('newColKey').value;
                                        if (label && key) {
                                            const newCol = { key, label, visible: true, order: currentColumns.length + 1 };
                                            setCurrentColumns([...currentColumns, newCol]);
                                            document.getElementById('newColLabel').value = '';
                                            document.getElementById('newColKey').value = '';
                                        } else {
                                            alert('Lütfen başlık ve anahtar giriniz.');
                                        }
                                    }}
                                    className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-1"
                                >
                                    <Zap size={16} />
                                    Ekle
                                </button>
                            </div>
                        </div>

                        <p className="text-xs text-gray-500 italic">* Değişiklikleri kaydettikten sonra ilgili sayfayı yenilemeniz gerekebilir.</p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Parametre Ekranı</h2>

            <div className="flex border-b border-gray-200 overflow-x-auto pb-1">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-6 py-3 font-semibold transition-colors duration-200 whitespace-nowrap
                            ${activeTab === tab.id
                                ? 'border-b-4 border-blue-600 text-blue-600'
                                : 'text-gray-500 hover:text-blue-600'
                            }`}
                    >
                        <tab.icon size={18} />
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="py-4">
                {renderContent()}
            </div>

            <div className="flex justify-end">
                <button
                    onClick={handleSave}
                    className="bg-green-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-green-700 shadow-lg flex items-center gap-2"
                >
                    <Save size={20} />
                    Ayarları Kaydet
                </button>
            </div>
        </div>
    );
}
