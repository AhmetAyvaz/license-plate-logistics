import React, { useState } from 'react';
import { Search, Send, MoreVertical, Phone, Video } from 'lucide-react';

export default function Messages({ onClose, onMarkRead }) {
    const [selectedUser, setSelectedUser] = useState(null);
    const [messageInput, setMessageInput] = useState('');

    // Mock users data
    const users = [
        { id: 1, name: 'Ahmet Yılmaz', role: 'Operasyon Müdürü', avatar: 'AY', status: 'online', lastMsg: 'Raporları kontrol ettin mi?', time: '10:30' },
        { id: 2, name: 'Mehmet Demir', role: 'Depo Sorumlusu', avatar: 'MD', status: 'offline', lastMsg: 'Yükleme tamamlandı.', time: 'Dün' },
        { id: 3, name: 'Ayşe Kaya', role: 'Güvenlik Amiri', avatar: 'AK', status: 'busy', lastMsg: 'Kapıdaki araç bekliyor.', time: '09:15' },
        { id: 4, name: 'Ali Vural', role: 'Sürücü', avatar: 'AV', status: 'online', lastMsg: 'Konuma ulaştım.', time: '11:45' },
    ];

    // Mock messages for a conversation
    const [messages, setMessages] = useState([
        { id: 1, sender: 'other', text: 'Merhaba, son durum nedir?', time: '10:00' },
        { id: 2, sender: 'me', text: 'Tüm araçlar sahaya alındı, yükleme başladı.', time: '10:05' },
        { id: 3, sender: 'other', text: 'Harika, raporu bekliyorum.', time: '10:06' },
    ]);

    const handleSendMessage = () => {
        if (!messageInput.trim()) return;
        setMessages([...messages, { id: Date.now(), sender: 'me', text: messageInput, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
        setMessageInput('');
        if (onMarkRead) onMarkRead(); // Clear badge on reply
    };

    return (
        <div className="absolute top-16 right-4 w-[800px] h-[600px] bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 flex animate-in fade-in zoom-in-95 duration-200">
            {/* Sidebar - User List */}
            <div className="w-1/3 border-r border-gray-100 bg-gray-50 flex flex-col">
                <div className="p-4 border-b border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-3">Mesajlar</h3>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Kişi veya mesaj ara..."
                            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {users.map(user => (
                        <div
                            key={user.id}
                            onClick={() => {
                                setSelectedUser(user);
                                if (onMarkRead) onMarkRead(); // Clear badge on read
                            }}
                            className={`p-3 flex gap-3 cursor-pointer hover:bg-white transition-colors border-b border-gray-100
                                ${selectedUser?.id === user.id ? 'bg-white border-l-4 border-l-blue-500 shadow-sm' : 'border-l-4 border-l-transparent'}`}
                        >
                            <div className="relative">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                                    {user.avatar}
                                </div>
                                <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white 
                                    ${user.status === 'online' ? 'bg-green-500' : user.status === 'busy' ? 'bg-red-500' : 'bg-gray-400'}`}></span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                    <h4 className="font-semibold text-gray-800 text-sm truncate">{user.name}</h4>
                                    <span className="text-[10px] text-gray-400">{user.time}</span>
                                </div>
                                <p className="text-xs text-gray-500 truncate">{user.lastMsg}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col bg-white">
                {selectedUser ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white shadow-sm z-10">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                                    {selectedUser.avatar}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-800">{selectedUser.name}</h4>
                                    <p className="text-xs text-green-500 flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                        Çevrimiçi
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-2 text-gray-400">
                                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors"><Phone size={18} /></button>
                                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors"><Video size={18} /></button>
                                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors"><MoreVertical size={18} /></button>
                            </div>
                        </div>

                        {/* Messages List */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                            {messages.map(msg => (
                                <div key={msg.id} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[70%] rounded-2xl px-4 py-2 shadow-sm
                                        ${msg.sender === 'me'
                                            ? 'bg-blue-600 text-white rounded-br-none'
                                            : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'}`}>
                                        <p className="text-sm">{msg.text}</p>
                                        <span className={`text-[10px] block text-right mt-1 opacity-70`}>{msg.time}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Input Area */}
                        <div className="p-4 bg-white border-t border-gray-100">
                            <div className="flex gap-2 items-center bg-gray-50 p-2 rounded-xl border border-gray-200 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
                                <input
                                    type="text"
                                    placeholder="Bir mesaj yazın..."
                                    className="flex-1 bg-transparent border-none focus:ring-0 text-sm px-2"
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                                />
                                <button
                                    onClick={handleSendMessage}
                                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                                >
                                    <Send size={16} />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 bg-gray-50/30">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Send size={32} className="text-gray-300" />
                        </div>
                        <p className="text-lg font-medium text-gray-500">Bir sohbet seçin</p>
                        <p className="text-sm">Mesajlaşmaya başlamak için soldan bir kişi seçin.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
