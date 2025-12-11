# BusinessSettings Yeni Mimarisi - Hızlı Başlangıç

## ⚡ 5 Dakikalık Genel Bakış

### Neler Değişti?

| Eski | Yeni | Fayda |
|-----|------|-------|
| Hardcoded Kolonlar | Dinamik Kolon Tanımı | ✅ Runtime'da değiştir |
| Sayfalarda Duplikasyon | Merkezi BusinessSettings Hub | ✅ Tek kaynaktan yönet |
| Değişiklik = Kod Edit | Değişiklik = UI Parametreleri | ✅ Kod yazma yok |
| Audit Yok | DynamicAuditLog Kaydı | ✅ Tüm değişiklikleri gözlemle |
| Herkes Değiştirebilir | SuperAdmin Only | ✅ Güvenlik ve Kontrol |

---

## 🚀 Hızlı Başlangıç

### 1️⃣ Backend'i Başlat

```bash
cd backend

# Virtual environment'i aktifleştir
source venv/bin/activate  # Linux/Mac
# veya
.\venv\Scripts\activate  # Windows

# Database migrations'ı uygula
python manage.py migrate

# Sayfa tanımlarını yükle (ilk kez)
python manage.py load_page_definitions

# Backend'i başlat
python manage.py runserver 0.0.0.0:8000
```

**✅ Backend Hazır**: http://localhost:8000/api/dynamics/

### 2️⃣ Frontend'i Başlat (Ayrı Terminal)

```bash
cd frontend

# Bağımlılıkları yükle (ilk kez)
npm install

# Development server'ı başlat
npm run dev
```

**✅ Frontend Hazır**: http://localhost:5173

---

## 🎮 Nasıl Kullanılır?

### BusinessSettings Paneline Erişim

1. **URL'ye Git**: http://localhost:5173
2. **Ayarlar Sekmesine Tıkla**: `⚙️ Settings`
3. **Business Settings Seçeneğine Tıkla**: `Sayfa Parametreleri`

### Kolon Yönetimi

#### 1. Sayfa Seç
```
Sayfa Seçiniz Dropdown'dan
├─ Sisteme Giriş İşlemleri
├─ Atama İşlemleri
├─ Yükleme İşlemleri
└─ ...9 toplam sayfa
```

#### 2. Kolon Görünürlüğünü Aç/Kapat
```
Kolon Tablosunda her kolon satırında:
👁️  Buton → Görünür
👁️‍🗨️ Buton → Gizli

✅ Veri KORUNUR
✅ Geri açılabilir
✅ Kullanıcı UI'da görmez
```

#### 3. Kolon Özelliklerini Düzenle
```
Edit (✏️) Butonuna Tıkla:
├─ Kolon Adı Değiştir
├─ Veri Türünü Seç
├─ Sıra Ayarla
└─ Zorunlu/Düzenlenebilir işaretle
```

#### 4. Kolon Sil
```
Sil (🗑️) Butonuna Tıkla:
├─ Onay Mesajı: "Tamamen silinecek!"
├─ Veri SİLİNİR
├─ Geri ALINAMAZ
└─ Audit Log'da backup kalır
```

#### 5. Tarihçeyi Gör
```
"Tarihçe" Butonuna Tıkla:
├─ Tüm parametrelendirme işlemleri
├─ Kimin ne zaman değiştirdiği
├─ Eski ve yeni değerler
└─ IP adresi ve tarayıcı info
```

---

## 🔐 SuperAdmin Olmak

### Django Admin Üstünden

```bash
# 1. Superuser oluştur
python manage.py createsuperuser
# Admin adı, email, şifre gir

# 2. Django Admin'e Git
http://localhost:8000/admin

# 3. Groups Sekmesine Git
Groups → SuperAdmin Grubu Oluştur

# 4. Kullanıcıyı Gruba Ekle
Users → Admin Kullanıcı → SuperAdmin Grubunu Seç

# 5. Kaydet
```

### Alternatif: Django ORM Üstünden

```bash
python manage.py shell

>>> from django.contrib.auth.models import Group, User
>>> group, created = Group.objects.get_or_create(name='SuperAdmin')
>>> user = User.objects.get(username='admin')
>>> user.groups.add(group)
>>> print(f"Admin SuperAdmin grubuna eklendi: {created}")
```

---

## 📊 API Endpoints

### Tüm Sayfaları Getir
```bash
GET /api/dynamics/tables/

# Yanıt:
[
  {
    "id": 4,
    "name": "vehicle_entries",
    "display_name": "Sisteme Giriş İşlemleri",
    "columns": [
      {
        "id": 11,
        "name": "plate",
        "display_name": "Plaka",
        "data_type": "TEXT",
        "is_visible": true,
        "order": 1
      },
      ...
    ]
  },
  ...
]
```

### Kolon Düzenle
```bash
PATCH /api/dynamics/columns/11/
Content-Type: application/json

{
  "display_name": "Araç Plakası",
  "order": 2,
  "is_editable": false
}

# Yanıt: 200 OK + Kolon Bilgisi
```

### Görünürlük Aç/Kapat
```bash
PATCH /api/dynamics/columns/11/toggle_visibility/
Content-Type: application/json

{
  "is_visible": false
}

# Yanıt: 
{
  "id": 11,
  "is_visible": false,
  "message": "Kolon gizlendi"
}
```

### Audit Loglarını Getir
```bash
GET /api/dynamics/audit-logs/
# Parametreler:
# ?table_id=4 → vehicle_entries'in tüm işlemleri
# ?column_id=11 → plate kolonu tüm işlemleri
# ?action=COLUMN_DELETE → sadece silme işlemleri

# Yanıt:
[
  {
    "id": 1,
    "action": "COLUMN_UPDATE",
    "table_display_name": "Sisteme Giriş İşlemleri",
    "column_display_name": "Plaka",
    "old_value": {...},
    "new_value": {...},
    "description": "Kolon güncellendi...",
    "performed_by": "admin@example.com",
    "ip_address": "192.168.1.100",
    "created_at": "2024-12-11T15:30:45Z"
  },
  ...
]
```

### Audit Log Özeti
```bash
GET /api/dynamics/audit-logs/summary/

# Yanıt:
{
  "total_logs": 45,
  "unique_actions": 8,
  "unique_users": 3,
  "last_action": "2024-12-11T15:30:45Z"
}
```

---

## 🔄 Real-Time Senkronizasyon

### BusinessSettings'de Değişiklik Yapılınca

```
1. Kolon Güncellenir (DB)
   ↓
2. DynamicAuditLog Kaydedilir
   ↓
3. configService.notifyColumnChange() Çağrılır
   ↓
4. TÜM AÇIK SAYFALAR otomatik yeniden yüklenir
   - EntryOperations
   - AssignmentOperations
   - LoadingOperations
   - etc.
   
✅ Browser'ı yenilemene gerek yok!
✅ Değişiklik anında yansıtılır!
```

### Backend'den Frontend'e Bildirim Mekanizması

```javascript
// Frontend: configService.js
let columnChangeListeners = {
  'vehicle_entries': [callback1, callback2, ...],
  'assignment_operations': [callback3, ...],
  ...
};

// BusinessSettings'den çağrılır:
configService.notifyColumnChange();  // Tüm sayfalar
configService.notifyColumnChange('vehicle_entries');  // Belirli sayfa

// Sayfalar abone olur:
configService.subscribeToColumnChanges('vehicle_entries', () => {
  reloadTableConfig();  // Yenile
});
```

---

## 📁 Dosya Yapısı

```
project/
├── backend/
│   ├── dynamics/
│   │   ├── models.py           ← DynamicTable, DynamicColumn, DynamicAuditLog
│   │   ├── views.py            ← ViewSet'ler (SuperAdmin kontrolü ile)
│   │   ├── serializers.py       ← API Serializerları
│   │   ├── urls.py             ← /api/dynamics/ routes
│   │   ├── migrations/
│   │   │   └── 0004_dynamicauditlog.py  ← Yeni model migration
│   │   └── management/commands/
│   │       └── load_page_definitions.py ← Sayfa otomatik yükleyici
│   ├── page_definitions.json   ← 9 sayfa ön tanımı
│   └── manage.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── BusinessSettings.jsx    ← Yeni merkezi admin paneli (400+ satır)
│   │   ├── services/
│   │   │   └── configService.js        ← Dinamik kolon API (iyileştirildi)
│   │   └── hooks/
│   │       └── useTableConfig.js       ← Hook (basitleştirildi)
│   └── ...
│
├── ARCHITECTURE_DETAILED.md   ← Detaylı teknik doku
└── README.md
```

---

## 🧪 Test Senaryoları

### Test 1: Kolon Gizle
```
1. BusinessSettings açılır
2. Sisteme Giriş İşlemleri seçilir
3. "Plaka" kolonunda göz ikonuna tıklanır
4. is_visible: false (gizlendi)
5. EntryOperations sayfası yenilenir
6. Plaka kolonı artık görünmüyor ✅
7. Tarihçede "COLUMN_VISIBILITY_TOGGLE" kaydı görülür ✅
```

### Test 2: Kolon Düzenle
```
1. BusinessSettings açılır
2. Yükleme İşlemleri seçilir
3. "Depo" kolonunda edit (✏️) tıklanır
4. Order: 2 → 1 değiştirilir
5. Kaydet butonuna tıklanır
6. LoadingOperations sayfası yenilenir
7. Depo kolonu artık 1. sırada ✅
8. Tarihçede "COLUMN_UPDATE" kaydı görülür ✅
```

### Test 3: Kolon Sil
```
1. BusinessSettings açılır
2. Beyaz Liste Yönetimi seçilir
3. "Açıklama" kolonunda sil (🗑️) tıklanır
4. Onay: "Tamamen silinecek"
5. DELETE işlemi yapılır
6. Tarihçede "COLUMN_DELETE" kaydı + old_value backup ✅
7. İlişkili tablo verileri de silinir
```

### Test 4: Tarihçe Görüntüle
```
1. Tarihçe butonuna tıklanır
2. Modal açılır
3. Tüm parametrelendirme işlemleri liste halinde
4. Kolon adı, işlem tipi, kimin yaptığı, ne zaman
5. Eski ve yeni değerler karşılaştırılabilir ✅
```

---

## ⚠️ Dikkat Edilecek Noktalar

### ✅ Doğru Yol

```javascript
// BusinessSettings'de değişiklik yap
Kolon adını değiştir → EntryOperations otomatik güncellenir

// Kod değiştirme
// Frontend kodunda hardcoded değer YARAT MAH
```

### ❌ Yanlış Yol

```javascript
// Direktten kod yazma
const DEFAULT_COLUMNS = [
  { key: 'plate', label: 'Plaka' }
];

// ❌ BusinessSettings'deki değişiklikler etkilenmez!
// ❌ Diğer sayfalarla uyuşmaz!
// ❌ Sync sorunu oluşur!

// ✅ Yerine:
const { columns } = useTableConfig('vehicle_entries', DEFAULT_COLUMNS);
// Default sadece fallback, gerçek veri DB'den
```

---

## 🆘 Sorun Giderme

### BusinessSettings Açılmıyor

```
Hata: "Parametreleri değiştirmek için SuperAdmin olmanız gerekir"

Çözüm:
1. Django Admin'e git: http://localhost:8000/admin
2. Users sekmesinden kullanıcıyı seç
3. Groups bölümünde SuperAdmin'i işaretle
4. Kaydet
5. Sayfayı yenile (Ctrl+R veya Cmd+R)
```

### Veritabanı Hatası

```
Error: "no such table: dynamics_dynamictable"

Çözüm:
python manage.py migrate
python manage.py load_page_definitions
```

### API Hatası 403

```
Hata: "Parametreleri değiştirmek için SuperAdmin olmanız gerekir"

Çözüm:
Geçerli bir JWT token ile istek yapılmalı
Authorization: Bearer <token>
```

### Sayfa Yenilenmez

```
Kolon değiştirdim ama sayfa değişmedi

Çözüm:
1. Browser'ı yenile: Ctrl+Shift+R (hard refresh)
2. Backend log'unu kontrol et: /tmp/backend.log
3. Frontend console'unu kontrol et: F12 → Console
4. configService.notifyColumnChange() çağrıldığından emin ol
```

---

## 📚 Daha Fazla Bilgi

- **Detaylı Mimarı**: [`ARCHITECTURE_DETAILED.md`](./ARCHITECTURE_DETAILED.md)
- **Backend Modelleri**: [`backend/dynamics/models.py`](./backend/dynamics/models.py)
- **Frontend Bileşeni**: [`frontend/src/components/BusinessSettings.jsx`](./frontend/src/components/BusinessSettings.jsx)
- **API Servisi**: [`frontend/src/services/configService.js`](./frontend/src/services/configService.js)

---

## 🎯 Özet

```
✅ Merkezi konfigürasyon sistemi kuruldu
✅ SuperAdmin kontrolü uygulandı
✅ Audit log tarihçesi aktif
✅ Real-time senkronizasyon çalışıyor
✅ Veri integriteleri korunuyor
✅ 9 sayfa ön-tanımlı
✅ Yeni sayfa ekleme hazır
✅ Kolon gizleme/silme seçenekleri aktif

🚀 Sistem HAZIR!
```
