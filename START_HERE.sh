#!/bin/bash

# UYGULAMAYI BAŞLATMAK İÇİN BU KOMUTLARı ÇALıŞTIR

WS="/home/ahmetayvaz/Downloads/license-plate-logistics-main /license-plate-logistics-main"

echo "🚀 BACKEND BAŞLANIYOR..."
cd "$WS/backend"
python3 manage.py runserver 0.0.0.0:8000 &
sleep 5

echo "🚀 FRONTEND BAŞLANIYOR..."
cd "$WS/frontend"
npm run dev &

sleep 5

echo ""
echo "═════════════════════════════════════════════════════════════"
echo "✅ UYGULAMALAR ÇALIŞIYOR!"
echo "═════════════════════════════════════════════════════════════"
echo ""
echo "📱 AÇMAK İÇİN TIKLAYINIZ:"
echo "👉 http://localhost:5173"
echo ""
echo "Sunucular:"
echo "  - Backend:  http://localhost:8000"
echo "  - Frontend: http://localhost:5173"
echo ""
echo "════════════════════════════════════════════════════════════════"
