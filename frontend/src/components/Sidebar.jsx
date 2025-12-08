import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Truck, ArrowRightLeft, Package, FileText, Settings, LogOut, User, Users, LockKeyhole, LayoutDashboard, Shield } from 'lucide-react';
import api from '../api';

const SidebarItem = ({ path, icon: Icon, label, isOpen, onClick }) => {
    const location = useLocation();
    const isActive = location.pathname.startsWith(path);

    return (
        <button
            onClick={onClick}
            className={`flex items-center justify-${isOpen ? 'start' : 'center'} w-full gap-3 px-4 ${isOpen ? 'py-3.5' : 'py-4'} rounded-xl transition-all duration-200 group font-medium text-sm ${isActive
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/40'
                : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
            title={label}
        >
            <Icon size={20} className={isActive ? 'text-white' : 'text-gray-400 group-hover:text-blue-500 transition-colors flex-shrink-0'} />
            {isOpen && <span className="whitespace-nowrap">{label}</span>}
        </button>
    );
};

export default function Sidebar({ isOpen, setIsOpen }) {
    const navigate = useNavigate();
    const [sidebarTitle, setSidebarTitle] = useState('PLAKA OTOMASYON');
    const [customPages, setCustomPages] = useState([]);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const [genRes, pagesRes] = await Promise.all([
                    api.get('parameters/general_settings/'),
                    api.get('parameters/page_configs/')
                ]);

                if (genRes.data && genRes.data.value && genRes.data.value.ui_sidebar_title) {
                    setSidebarTitle(genRes.data.value.ui_sidebar_title);
                }
                if (pagesRes.data && pagesRes.data.value) {
                    setCustomPages(pagesRes.data.value);
                }
            } catch (error) {
                console.log("Settings fetch error", error);
            }
        };
        fetchSettings();
    }, []);

    const handleNavigate = (path) => {
        navigate(path);
    };

    return (
        <aside className={`${isOpen ? 'w-72' : 'w-24'} m-4 rounded-3xl bg-white text-gray-800 flex flex-col h-[calc(100vh-2rem)] shadow-2xl shadow-blue-100/50 z-20 transition-all duration-300 ease-in-out flex-shrink-0 border border-gray-100`}>
            <div className="p-6 flex items-center justify-start flex-shrink-0 border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 bg-gradient-to-br from-blue-600 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/40 flex-shrink-0 ${!isOpen && 'mx-auto'}`}>
                        <Truck className="text-white" size={24} />
                    </div>
                    {isOpen && (
                        <div className="whitespace-nowrap overflow-hidden">
                            <h1 className="text-xl font-bold tracking-tight text-gray-900">{sidebarTitle}</h1>
                            <p className="text-xs text-gray-500 font-medium tracking-wide">Lojistik Sistemi</p>
                        </div>
                    )}
                </div>
            </div>

            <nav className="flex-1 flex flex-col px-4 pt-4 space-y-2 overflow-y-auto custom-scrollbar overflow-x-hidden">
                <SidebarItem path="/dashboard" icon={LayoutDashboard} label="Dashboard" isOpen={isOpen} onClick={() => handleNavigate('/dashboard')} />
                <SidebarItem path="/entry" icon={Truck} label="Sisteme Giriş İşlemleri" isOpen={isOpen} onClick={() => handleNavigate('/entry')} />
                <SidebarItem path="/assignment" icon={ArrowRightLeft} label="Atama İşlemleri" isOpen={isOpen} onClick={() => handleNavigate('/assignment')} />
                <SidebarItem path="/loading" icon={Package} label="Yükleme İşlemleri" isOpen={isOpen} onClick={() => handleNavigate('/loading')} />
                <SidebarItem path="/whitelist" icon={LockKeyhole} label="Beyaz Liste Yönetimi" isOpen={isOpen} onClick={() => handleNavigate('/whitelist')} />

                {customPages.length > 0 && (
                    <>
                        <div className="h-px bg-gray-100 my-4" />
                        {isOpen && <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">ÖZEL SAYFALAR</p>}
                        {customPages.map(page => (
                            <SidebarItem
                                key={page.id}
                                path={`/custom/${page.id}`}
                                icon={FileText}
                                label={page.title}
                                isOpen={isOpen}
                                onClick={() => handleNavigate(`/custom/${page.id}`)}
                            />
                        ))}
                    </>
                )}

                <div className="h-px bg-gray-100 my-4" />

                {isOpen && <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">RAPORLAR</p>}
                <SidebarItem path="/reports/plate" icon={FileText} label="Plaka Bazlı Rapor" isOpen={isOpen} onClick={() => handleNavigate('/reports/plate')} />
                <SidebarItem path="/reports/user" icon={User} label="Kullanıcı Bazlı Rapor" isOpen={isOpen} onClick={() => handleNavigate('/reports/user')} />
                <SidebarItem path="/reports/daily" icon={FileText} label="Günlük Operasyon Raporu" isOpen={isOpen} onClick={() => handleNavigate('/reports/daily')} />

                <div className="h-px bg-gray-100 my-4" />

                {isOpen && <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">SİSTEM YÖNETİMİ</p>}
                <SidebarItem path="/users" icon={Users} label="Kullanıcı Yönetimi" isOpen={isOpen} onClick={() => handleNavigate('/users')} />
                <SidebarItem path="/roles" icon={Shield} label="Rol Yönetimi" isOpen={isOpen} onClick={() => handleNavigate('/roles')} />
                <SidebarItem path="/settings" icon={Settings} label="Parametre Ekranı" isOpen={isOpen} onClick={() => handleNavigate('/settings')} />
            </nav>

            <div className="p-4 mt-auto flex-shrink-0 border-t border-gray-100">
                <div className={`bg-gray-50 rounded-2xl p-4 border border-gray-100 mb-2 ${!isOpen && 'flex justify-center'}`}>
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-blue-600 shadow-md border border-gray-100 flex-shrink-0">
                            <User size={20} />
                        </div>
                        {isOpen && (
                            <div className="overflow-hidden">
                                <p className="text-sm font-bold text-gray-900 whitespace-nowrap">Admin User</p>
                                <p className="text-xs text-gray-500 whitespace-nowrap">Yönetici</p>
                            </div>
                        )}
                    </div>
                </div>
                <button className={`flex items-center gap-3 px-4 py-3 w-full text-red-500 bg-red-50 hover:bg-red-100 rounded-xl transition-all font-medium ${!isOpen && 'justify-center'}`} title="Çıkış Yap">
                    <LogOut size={20} className="text-red-500" />
                    {isOpen && <span className="whitespace-nowrap">Çıkış Yap</span>}
                </button>
            </div>
        </aside>
    );
}
