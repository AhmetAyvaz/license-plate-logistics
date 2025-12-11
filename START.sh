#!/bin/bash

# ============================================================================
# PLAKA OTOMASYONu - Uygulama Başlatıcı
# ============================================================================
# Bu script uygulamayı tamamen çalıştırır:
# 1. Backend sunucusunu (Django) 8000 portunda başlatır
# 2. Frontend sunucusunu (Vite) 5173 portunda başlatır
# 3. Otomatik olarak tarayıcıda açar
# ============================================================================

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# Renkli output için
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}"
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║          PLAKA OTOMASYON - Uygulama Başlatıcısı                ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# ============================================================================
# 1. BACKEND KONTROLÜ VE BAŞLATMA
# ============================================================================
echo -e "${YELLOW}[1/4] Backend sunucusu başlatılıyor...${NC}"

# Eski process'i kapat
pkill -f "python manage.py runserver" 2>/dev/null || true
sleep 1

cd "$BACKEND_DIR"

# Virtual environment kontrol et
if [ ! -d "venv" ]; then
    echo -e "${YELLOW}Virtual environment oluşturuluyor...${NC}"
    python3 -m venv venv
fi

# Virtual environment'ı aktif et
source venv/bin/activate

# Dependencies yükle
echo -e "${YELLOW}Backend dependencies yükleniyor...${NC}"
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt

# Migrations uygula
echo -e "${YELLOW}Veritabanı migrations uygulanıyor...${NC}"
python manage.py migrate --noinput

# Backend'i arka planda başlat
echo -e "${GREEN}✓ Backend başlatılıyor: http://localhost:8000${NC}"
nohup python manage.py runserver 0.0.0.0:8000 > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
sleep 2

# Backend'in başladığını kontrol et
if curl -s http://localhost:8000/api/dynamics/tables/ > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend çalışıyor (PID: $BACKEND_PID)${NC}"
else
    echo -e "${RED}✗ Backend başarısız. Log: cat /tmp/backend.log${NC}"
    exit 1
fi

# ============================================================================
# 2. FRONTEND BAŞLATMA
# ============================================================================
echo -e "${YELLOW}[2/4] Frontend sunucusu başlatılıyor...${NC}"

# Eski process'i kapat
pkill -f "npm run dev" 2>/dev/null || true
sleep 1

cd "$FRONTEND_DIR"

# Dependencies yükle
echo -e "${YELLOW}Frontend dependencies yükleniyor...${NC}"
npm install --silent

# Frontend'i arka planda başlat
echo -e "${GREEN}✓ Frontend başlatılıyor: http://localhost:5173${NC}"
nohup npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 3

# Frontend'in başladığını kontrol et
if curl -s http://localhost:5173/ > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Frontend çalışıyor (PID: $FRONTEND_PID)${NC}"
else
    echo -e "${RED}✗ Frontend başarısız. Log: cat /tmp/frontend.log${NC}"
    exit 1
fi

# ============================================================================
# 3. ÖZET
# ============================================================================
echo -e "${CYAN}"
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║                    ✓ UYGULAMA BAŞLATILDI                      ║"
echo "╠════════════════════════════════════════════════════════════════╣"
echo "║ Backend Sunucusu:  http://localhost:8000                      ║"
echo "║ Frontend Sunucusu: http://localhost:5173                      ║"
echo "║                                                                ║"
echo "║ Process IDs:                                                   ║"
echo "║   Backend:  $BACKEND_PID"
echo "║   Frontend: $FRONTEND_PID"
echo "║                                                                ║"
echo "║ Loglar:                                                        ║"
echo "║   Backend:  tail -f /tmp/backend.log                          ║"
echo "║   Frontend: tail -f /tmp/frontend.log                         ║"
echo "║                                                                ║"
echo "║ Uygulamayı durdurmak için: CTRL+C tuşuna basın               ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# ============================================================================
# 4. TARAYICI AÇMA
# ============================================================================
sleep 1
echo -e "${YELLOW}[3/4] Tarayıcı açılıyor...${NC}"

if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:5173 &
elif command -v open &> /dev/null; then
    open http://localhost:5173 &
else
    echo -e "${YELLOW}⚠ Tarayıcı otomatik açılamadı. Manuel olarak açın:${NC}"
    echo -e "${CYAN}   http://localhost:5173${NC}"
fi

echo -e "${YELLOW}[4/4] Tamamlandı!${NC}"

# ============================================================================
# 5. PROCESS'LERI MONITOR ET
# ============================================================================
# SIGINT (Ctrl+C) alırsa process'leri kapat
trap "echo -e '\n${YELLOW}Uygulamayı kapatıyorum...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT

# Process'lerin çalıştığını kontrol et
while true; do
    if ! kill -0 $BACKEND_PID 2>/dev/null; then
        echo -e "${RED}✗ Backend process kapandı!${NC}"
        break
    fi
    if ! kill -0 $FRONTEND_PID 2>/dev/null; then
        echo -e "${RED}✗ Frontend process kapandı!${NC}"
        break
    fi
    sleep 5
done
