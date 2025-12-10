import React, { useState, useEffect } from 'react';
import { Save, Factory, Database } from 'lucide-react';
import api from '../api';
import BusinessSettings from './BusinessSettings';

export default function Settings() {
    const [activeTab, setActiveTab] = useState('general');
    const [generalSettings, setGeneralSettings] = useState({
        company_name: 'PLAKA OTOMASYON A.Ş.',
        db_type: 'PostgreSQL',
        db_host: '',
        db_port: '',
        db_user: '',
        db_pass: '',
        db_name: '',
        ui_sidebar_title: 'PLAKA OTOMASYON',
        ui_login_btn: 'Giriş Yap'
    });

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const genRes = await api.get('parameters/general_settings/');
                if (genRes.data && genRes.data.value) {
                    setGeneralSettings(genRes.data.value);
                }
            } catch (error) {
                console.log("Settings not found, using defaults");
            }
        };
        fetchSettings();
    }, []);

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
            } else if (activeTab === 'business_settings') {
                // BusinessSettings component saves changes automatically via API
                alert('İşletme ayarları otomatik olarak kaydedilmektedir. Herhangi bir değişiklik yapıldığında anında kaydedilir.');
            }
        } catch (error) {
            console.error("Save error:", error);
            alert('Kaydetme hatası.');
        }
    };

    const tabs = [
        { id: 'general', label: 'Genel Ayarlar', icon: Factory },
        { id: 'business_settings', label: 'İşletme Ayarları', icon: Database },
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
            case 'business_settings':
                return <BusinessSettings />;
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
