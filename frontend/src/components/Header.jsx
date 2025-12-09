import React, { useState } from 'react';
import { ArrowRightLeft, Bell, MessageSquare } from 'lucide-react';
import Notifications from './Notifications';
import Messages from './Messages';

export default function Header({ isSidebarOpen, setIsSidebarOpen }) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showMessages, setShowMessages] = useState(false);

    // Mock unread states
    const [unreadNotifications, setUnreadNotifications] = useState(true);
    const [unreadMessages, setUnreadMessages] = useState(true);

    const handleMarkNotificationsRead = () => {
        setUnreadNotifications(false);
    };

    const handleMarkMessagesRead = () => {
        setUnreadMessages(false);
    };

    return (
        <header className="h-24 flex items-center justify-between px-8 z-10 flex-shrink-0 bg-white border-b border-gray-100 shadow-sm relative">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-600 transition-all focus:outline-none"
                    aria-label="Toggle Sidebar"
                >
                    <ArrowRightLeft size={20} className={`transform transition-transform duration-300 ${isSidebarOpen ? 'rotate-180' : 'rotate-0'}`} />
                </button>
                <div>
                    <h2 className="text-xl font-semibold text-gray-700 tracking-tight">Operasyon Yönetim Merkezi</h2>
                    <p className="text-sm text-gray-500 font-medium">Hoşgeldiniz</p>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative">
                    <button
                        onClick={() => {
                            setShowNotifications(!showNotifications);
                            setShowMessages(false);
                        }}
                        className={`p-3 rounded-full transition-all relative ${showNotifications ? 'bg-blue-100 text-blue-600' : 'text-gray-600 bg-gray-200 hover:bg-gray-300'}`}
                        title="Bildirimler"
                    >
                        <Bell size={20} />
                        {unreadNotifications && (
                            <>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                            </>
                        )}
                    </button>
                    {showNotifications && <Notifications onClose={() => setShowNotifications(false)} onMarkRead={handleMarkNotificationsRead} />}
                </div>

                <div className="relative">
                    <button
                        onClick={() => {
                            setShowMessages(!showMessages);
                            setShowNotifications(false);
                        }}
                        className={`p-3 rounded-full transition-all relative ${showMessages ? 'bg-blue-100 text-blue-600' : 'text-gray-600 bg-gray-200 hover:bg-gray-300'}`}
                        title="Mesajlaşma"
                    >
                        <MessageSquare size={20} />
                        {unreadMessages && (
                            <>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
                            </>
                        )}
                    </button>
                    {showMessages && <Messages onClose={() => setShowMessages(false)} onMarkRead={handleMarkMessagesRead} />}
                </div>
            </div>
        </header>
    );
}
