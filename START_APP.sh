#!/bin/bash

WS="/home/ahmetayvaz/Downloads/license-plate-logistics-main /license-plate-logistics-main"

echo "════════════════════════════════════════════════════════════════"
echo "🚀 UYGULAMALAR BAŞLATILIYOR..."
echo "════════════════════════════════════════════════════════════════"
echo ""

# Eski processları kapat
echo "🔄 Eski processler temizleniyor..."
pkill -f "python3.*runserver" 2>/dev/null || true
pkill -f "npm run dev" 2>/dev/null || true
sleep 2

# Backend başlat
echo "✅ Adım 1: Backend başlatılıyor (port 8000)..."
cd "$WS/backend"
python3 manage.py runserver 0.0.0.0:8000 2>&1 &
DJANGO_PID=$!
sleep 5

echo ""
echo "✅ Adım 2: Frontend başlatılıyor (port 5173)..."
cd "$WS/frontend"
npm run dev 2>&1 &
VITE_PID=$!
sleep 5

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "✨ BAŞLATMA TAMAMLANDI!"
echo "════════════════════════════════════════════════════════════════"
echo ""
echo "📱 SAYFAYİ AÇMAK:"
echo "   👉 http://localhost:5173"
echo ""
echo "Sunucular:"
echo "   Backend:  http://localhost:8000"
echo "   Frontend: http://localhost:5173"
echo ""
echo "════════════════════════════════════════════════════════════════"

# Keep script running
wait
