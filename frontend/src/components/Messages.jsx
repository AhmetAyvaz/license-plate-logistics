import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, Trash2, X } from 'lucide-react';
import { messageService } from '../services/messageService';
import { userService } from '../services/userService';

export default function Messages({ onClose, onMarkRead }) {
    const [selectedUser, setSelectedUser] = useState(null);
    const [messageInput, setMessageInput] = useState('');
    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const messagesEndRef = useRef(null);

    // Mevcut kullanıcıyı yükle
    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const user = await userService.getCurrentUser();
                setCurrentUser(user);
            } catch (err) {
                console.error('Error fetching current user:', err);
            }
        };
        fetchCurrentUser();
    }, []);

    // Konuşmaları yükle
    useEffect(() => {
        fetchConversations();
        const interval = setInterval(fetchConversations, 5000); // 5 sn'de bir yenile
        return () => clearInterval(interval);
    }, []);

    const fetchConversations = async () => {
        try {
            const data = await messageService.getConversations();
            setConversations(data);
        } catch (err) {
            console.error('Error fetching conversations:', err);
        }
    };

    // Seçili kullanıcıyla mesajları yükle
    useEffect(() => {
        if (selectedUser) {
            fetchMessagesWithUser(selectedUser.id);
            if (onMarkRead) onMarkRead();
        }
    }, [selectedUser]);

    const fetchMessagesWithUser = async (userId) => {
        try {
            setLoading(true);
            const data = await messageService.getMessagesWithUser(userId);
            setMessages(data);
            setError('');
        } catch (err) {
            setError('Mesajlar yüklenemedi');
            console.error('Error:', err);
        } finally {
            setLoading(false);
        }
    };

    // Mesaj gönder
    const handleSendMessage = async () => {
        if (!messageInput.trim() || !selectedUser) return;

        const content = messageInput;
        setMessageInput('');

        try {
            const newMessage = await messageService.sendMessage(selectedUser.id, content);
            setMessages([...messages, newMessage]);
            scrollToBottom();
            setError('');
        } catch (err) {
            // Permisyon hatasını kontrol et
            const errorMsg = err.response?.data?.error || err.message;
            if (err.response?.data?.permission_denied) {
                setError('⚠️ Kimseyle mesajlaşmaya yetkiniz bulunmamaktadır');
            } else {
                setError('Mesaj gönderilemedi: ' + errorMsg);
            }
            setMessageInput(content); // Geri yaz
        }
    };

    // Mesajı sil (soft delete)
    const handleDeleteMessage = async (messageId) => {
        if (!window.confirm('Bu mesajı silmek istediğinize emin misiniz?')) return;

        try {
            await messageService.deleteMessage(messageId);
            setMessages(messages.filter(m => m.id !== messageId));
        } catch (err) {
            setError('Mesaj silinemedi');
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // Arama filtrelemesi
    const filteredConversations = conversations.filter(conv =>
        conv.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        conv.first_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        const now = new Date();
        const isToday = date.toDateString() === now.toDateString();
        
        if (isToday) {
            return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        } else {
            return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
        }
    };

    return (
        <div className="absolute top-16 right-4 w-[850px] h-[600px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 flex animate-in fade-in zoom-in-95 duration-200">
            {/* Sidebar - Konuşma Listesi */}
            <div className="w-80 border-r border-gray-100 bg-gray-50 flex flex-col">
                {/* Header */}
                <div className="p-4 border-b border-gray-100">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="font-bold text-gray-800">Mesajlar</h3>
                        <button
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 transition"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Kişi ara..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* Konuşma Listesi */}
                <div className="flex-1 overflow-y-auto">
                    {filteredConversations.length === 0 ? (
                        <div className="p-4 text-center">
                            {conversations.length === 0 && (
                                <div className="text-orange-600 bg-orange-50 border border-orange-200 rounded-lg p-3 text-sm">
                                    <p className="font-semibold mb-1">⚠️ Kimseyle mesajlaşmaya yetkiniz bulunmamaktadır</p>
                                    <p className="text-xs text-orange-600">Sistem yöneticisine başvurunuz</p>
                                </div>
                            )}
                            {conversations.length > 0 && (
                                <p className="text-gray-500 text-sm">Sonuç bulunamadı</p>
                            )}
                        </div>
                    ) : (
                        filteredConversations.map(conv => (
                            <div
                                key={conv.id}
                                onClick={() => setSelectedUser(conv)}
                                className={`p-3 flex gap-3 cursor-pointer hover:bg-white transition-colors border-b border-gray-100
                                    ${selectedUser?.id === conv.id ? 'bg-white border-l-4 border-l-blue-500 shadow-sm' : 'border-l-4 border-l-transparent'}`}
                            >
                                <div className="relative flex-shrink-0">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                                        {conv.first_name.charAt(0)}{conv.last_name.charAt(0)}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-semibold text-gray-800 text-sm truncate">
                                            {conv.first_name} {conv.last_name}
                                        </h4>
                                        <span className="text-[10px] text-gray-400">
                                            {conv.last_message && formatTime(conv.last_message.created_at)}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 truncate">
                                        {conv.last_message ? conv.last_message.content : 'Mesaj yok'}
                                    </p>
                                    {conv.unread_count > 0 && (
                                        <div className="mt-1 inline-block">
                                            <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-bold">
                                                {conv.unread_count}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col bg-white">
                {selectedUser ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-gray-50 to-white shadow-sm">
                            <div>
                                <h4 className="font-bold text-gray-900">
                                    {selectedUser.first_name} {selectedUser.last_name}
                                </h4>
                                <p className="text-xs text-gray-500">{selectedUser.username}</p>
                            </div>
                        </div>

                        {/* Mesajlar */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                            {error && (
                                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                                    {error}
                                </div>
                            )}
                            
                            {loading ? (
                                <div className="text-center text-gray-400 py-8">Yükleniyor...</div>
                            ) : messages.length === 0 ? (
                                <div className="text-center text-gray-400 py-8">
                                    Henüz mesaj bulunmamaktadır. Konuşmayı başlatın!
                                </div>
                            ) : (
                                messages.map(msg => {
                                    const isMine = msg.sender === currentUser?.id || msg.sender_id === currentUser?.id;
                                    return (
                                        <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                            <div
                                                className={`group flex gap-2 items-end max-w-xs ${
                                                    isMine
                                                        ? 'flex-row-reverse'
                                                        : 'flex-row'
                                                }`}
                                            >
                                                <div
                                                    className={`p-3 rounded-2xl ${
                                                        isMine
                                                            ? 'bg-blue-500 text-white rounded-br-sm'
                                                            : 'bg-gray-200 text-gray-900 rounded-bl-sm'
                                                    } shadow-sm break-words`}
                                                >
                                                    <p className="text-sm">{msg.content}</p>
                                                    <p className={`text-[10px] mt-1 ${
                                                        isMine ? 'text-blue-100' : 'text-gray-500'
                                                    }`}>
                                                        {formatTime(msg.created_at)}
                                                    </p>
                                                </div>
                                                {isMine && (
                                                    <button
                                                        onClick={() => handleDeleteMessage(msg.id)}
                                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-gray-400 hover:text-red-500"
                                                        title="Sil"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Mesaj Input */}
                        <div className="p-4 border-t border-gray-100 bg-white">
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                    placeholder="Mesaj yazın..."
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                    onClick={handleSendMessage}
                                    disabled={!messageInput.trim()}
                                    className="p-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                    title="Gönder (Enter)"
                                >
                                    <Send size={20} />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-white">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" />
                                    <path opacity=".5" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10z" />
                                </svg>
                            </div>
                            <p className="text-gray-500 font-medium">Sohbet başlatmak için bir kişi seçin</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
