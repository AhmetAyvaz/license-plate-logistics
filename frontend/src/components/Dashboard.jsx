import React, { useEffect, useState } from 'react';
import { Truck, CheckCircle, AlertCircle, AlertTriangle } from 'lucide-react';
import api from '../api';

const DashboardCard = ({ title, value, icon: Icon, color }) => {
    const colorClasses = {
        blue: 'from-blue-500 to-indigo-500',
        green: 'from-green-500 to-emerald-500',
        red: 'from-red-500 to-pink-500',
        orange: 'from-orange-500 to-yellow-500',
    };
    const iconColor = colorClasses[color] || 'from-gray-500 to-gray-700';

    return (
        <div className="bg-white p-6 rounded-3xl shadow-xl border border-gray-100 flex justify-between items-start">
            <div>
                <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
                <p className="text-4xl font-extrabold text-gray-900">{value}</p>
            </div>
            <div className={`p-3 rounded-xl text-white shadow-lg bg-gradient-to-br ${iconColor}`}>
                <Icon size={28} />
            </div>
        </div>
    );
};

export default function Dashboard() {
    const [stats, setStats] = useState({
        total_entries: 0,
        completed: 0,
        unauthorized: 0,
        wrong_depot: 0
    });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get('dashboard/');
                setStats(response.data);
            } catch (error) {
                console.error("Dashboard stats fetch error:", error);
                setError('İstatistikler yüklenemedi. Lütfen daha sonra tekrar deneyin.');
                // Default values ile devam et
                setStats({
                    total_entries: 0,
                    completed: 0,
                    unauthorized: 0,
                    wrong_depot: 0
                });
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
        // Poll every 30 seconds
        const interval = setInterval(fetchStats, 30000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Anlık Kontrol Merkezi</h2>

            {error && (
                <div className="p-4 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <DashboardCard title="Toplam Kayıtlı Giriş" value={stats.total_entries} icon={Truck} color="blue" />
                <DashboardCard title="Tamamlanan İşlemler" value={stats.completed} icon={CheckCircle} color="green" />
                <DashboardCard title="İzinsiz Girişler" value={stats.unauthorized} icon={AlertCircle} color="red" />
                <DashboardCard title="Hatalı Depo Girişleri" value={stats.wrong_depot} icon={AlertTriangle} color="orange" />
            </div>

            <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Giriş/Çıkış Grafik Analizi</h3>
                <div className="h-64 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
                    <p className="text-gray-500">Grafik Alanı (Chart.js entegrasyonu buraya gelecek)</p>
                </div>
            </div>
        </div>
    );
}
