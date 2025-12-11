import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Bell, MessageSquare } from 'lucide-react';
import Notifications from './Notifications';
import Messages from './Messages';
import { messageService } from '../services/messageService';

export default function Header({ isSidebarOpen, setIsSidebarOpen }) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showMessages, setShowMessages] = useState(false);
    const [unreadNotifications, setUnreadNotifications] = useState(false);
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);

    // Mesaj sayısını yükle
    useEffect(() => {
        const fetchUnreadMessages = async () => {
            try {
                const conversations = await messageService.getConversations();
                const totalUnread = conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
                setUnreadMessagesCount(totalUnread);
            } catch (err) {
                console.error('Error fetching unread messages:', err);
            }
        };

        fetchUnreadMessages();
        const interval = setInterval(fetchUnreadMessages, 5000); // 5 sn'de bir kontrol et
        return () => clearInterval(interval);
    }, []);

    const handleMarkNotificationsRead = () => {
        setUnreadNotifications(false);
    };

    const handleMarkMessagesRead = () => {
        setUnreadMessagesCount(0);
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
                        {unreadMessagesCount > 0 && (
                            <>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full flex items-center justify-center text-[8px] text-white font-bold">
                                    {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                                </span>
                            </>
                        )}
                    </button>
                    {showMessages && <Messages onClose={() => setShowMessages(false)} onMarkRead={handleMarkMessagesRead} />}
                </div>
            </div>
        </header>
    );
}
