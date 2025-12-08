import React from 'react';
import { Bell, CheckCircle, AlertCircle, Info } from 'lucide-react';

export default function Notifications({ onClose, onMarkRead }) {
    // Mock notifications data
    const notifications = [
        { id: 1, type: 'success', title: 'Yükleme Tamamlandı', message: '34 ABC 123 plakalı araç yüklemesi tamamlandı.', time: '5 dk önce' },
        { id: 2, type: 'info', title: 'Yeni Atama', message: '34 XYZ 789 plakalı araç Depo-1\'e atandı.', time: '12 dk önce' },
        { id: 3, type: 'warning', title: 'Bekleyen Araç', message: 'Giriş kapısında bekleyen 2 yeni araç var.', time: '30 dk önce' },
        { id: 4, type: 'success', title: 'Rapor Hazır', message: 'Günlük operasyon raporu oluşturuldu.', time: '1 saat önce' },
    ];

    const getIcon = (type) => {
        switch (type) {
            case 'success': return <CheckCircle size={16} className="text-green-500" />;
            case 'warning': return <AlertCircle size={16} className="text-orange-500" />;
            case 'info': return <Info size={16} className="text-blue-500" />;
            default: return <Bell size={16} className="text-gray-500" />;
        }
    };

    return (
        <div className="absolute top-16 right-20 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-gray-800">Bildirimler</h3>
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">4 Yeni</span>
            </div>
            <div className="max-h-96 overflow-y-auto">
                {notifications.map(notif => (
                    <div key={notif.id} className="p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer group">
                        <div className="flex gap-3">
                            <div className={`mt-1 p-1.5 rounded-full bg-opacity-10 
                                ${notif.type === 'success' ? 'bg-green-500' :
                                    notif.type === 'warning' ? 'bg-orange-500' : 'bg-blue-500'}`}>
                                {getIcon(notif.type)}
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 transition-colors">{notif.title}</h4>
                                <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                                <span className="text-[10px] text-gray-400 mt-2 block">{notif.time}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <div className="p-3 text-center border-t border-gray-100 bg-gray-50">
                <button
                    onClick={onMarkRead}
                    className="text-xs font-medium text-blue-600 hover:text-blue-800"
                >
                    Tümünü Okundu İşaretle
                </button>
            </div>
        </div>
    );
}
