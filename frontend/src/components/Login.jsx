import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Lock, User, AlertCircle, Loader } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!username || !password) {
        setError('Kullanıcı adı ve şifre gereklidir.');
        setLoading(false);
        return;
      }

      // Backend token login endpoint'ini çağır
      const response = await axios.post(`${API_URL}/login/`, {
        username,
        password
      });

      const data = response.data;

      if (data.token) {
        // Token ve kullanıcı bilgisini localStorage'a kaydet
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({
          id: data.user_id,
          username: data.username,
          email: data.email,
          is_superuser: data.is_superuser,
          is_super_admin: data.is_super_admin
        }));

        // Axios default header'ına token ekle
        axios.defaults.headers.common['Authorization'] = `Token ${data.token}`;

        setError('');
        navigate('/dashboard');
      } else {
        setError('Giriş başarısız. Lütfen daha sonra tekrar deneyin.');
      }
    } catch (err) {
      console.error('Login hatası:', err);
      if (err.response?.status === 401) {
        setError('Geçersiz kullanıcı adı veya şifre.');
      } else if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else {
        setError('Giriş başarısız. Lütfen daha sonra tekrar deneyin.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-slate-900 relative overflow-hidden">
      {/* Arka plan dekorasyon */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 -z-10"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10 -z-10"></div>

      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md relative overflow-hidden z-10">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-cyan-500"></div>

        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
            <Truck className="text-blue-600" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-gray-800">PLAKA OTOMASYON</h1>
          <p className="text-gray-500 text-sm mt-1">Lojistik Yönetim Sistemi</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          {/* Hata Mesajı */}
          {error && (
            <div className="p-4 bg-red-50 text-red-600 text-sm rounded-lg border border-red-200 flex gap-3">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Kullanıcı Adı */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <User size={16} className="inline mr-2" />
              Kullanıcı Adı
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Kullanıcı adınızı giriniz"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              disabled={loading}
              autoComplete="username"
            />
          </div>

          {/* Şifre */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Lock size={16} className="inline mr-2" />
              Şifre
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Şifrenizi giriniz"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          {/* Giriş Butonu */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold py-3 rounded-lg transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader size={18} className="animate-spin" />
                Giriş Yapılıyor...
              </>
            ) : (
              'Giriş Yap'
            )}
          </button>
        </form>

        {/* Test Kullanıcı Bilgisi */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-xs text-gray-600">
          <p className="font-semibold text-blue-900 mb-2">📋 Test Kullanıcısı:</p>
          <p className="mb-1">
            <span className="font-mono bg-white px-2 py-1 rounded">Kullanıcı Adı: admin</span>
          </p>
          <p>
            <span className="font-mono bg-white px-2 py-1 rounded">Şifre: Superadmin123!</span>
          </p>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-200 text-center text-xs text-gray-500">
          <p>© 2024 Plaka Otomasyon Sistemi. Tüm Hakları Saklıdır.</p>
        </div>
      </div>
    </div>
  );
}
