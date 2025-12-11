# BusinessSettings Mimarisinin Detaylı Tasarımı

## Özet

Bu dokümanda, yeni **Merkezi Parametrelendirme Sistemi**nin tasarımı, uygulaması ve kullanımı açıklanmıştır. Sistem, tüm sayfa ve kolon yapılandırmalarının tek bir yerden yönetilmesini sağlar.

---

## 1. Mimari Genel Bakış

### Eski Sistem (Sorunlu)
```
Hardcoded Configs       Manual Updates       Sayfalarda Duplikasyon
EntryOps.jsx ─┐
AssignmentOps ├─ Hepsi Aynı Verileri      ❌ Senkronizasyon Sorunu
LoadingOps   ─┘    Tekrardan Tutuyor       ❌ Bakım Zor
```

### Yeni Sistem (Merkezi Hub)
```
┌─────────────────────────────────────┐
│    BusinessSettings (Admin Panel)   │
│  - Sayfa Seçimi                     │
│  - Kolon Düzenleme                  │
│  - Görünürlük Kontrolü              │
│  - Audit Tarihçesi                  │
└──────────────┬──────────────────────┘
               │ Veritabanında Güncelle
               ▼
┌─────────────────────────────────────┐
│    DynamicTable & DynamicColumn     │
│    (PostgreSQL/SQLite)              │
└──────────────┬──────────────────────┘
               │ Dinamik Yükleme
               ▼
┌─────────────────────────────────────┐
│   EntryOps, AssignmentOps, etc.    │
│   (Tüm sayfalar aynı kaynaktan)    │
│   ✅ Senkronize                     │
│   ✅ Bakımı Kolay                   │
└─────────────────────────────────────┘
```

---

## 2. Veritabanı Şeması

### DynamicTable Modeli
```python
DynamicTable
├── id (PK)
├── name: "vehicle_entries"                    # DB identifier
├── display_name: "Sisteme Giriş İşlemleri"   # UI label
├── description: "Araç giriş işlemlerinin..." # Açıklama
├── is_active: True
├── created_at, updated_at
└── columns (FK Relationship)
```

### DynamicColumn Modeli
```python
DynamicColumn
├── id (PK)
├── table_id (FK → DynamicTable)              # Hangi sayfaya ait
├── name: "plate"                             # DB column name
├── display_name: "Plaka"                     # UI gösterilecek ad
├── data_type: "TEXT"                         # Veri türü
├── field_type: "text"                        # UI field tipi
├── is_required: True
├── is_visible: True    ⭐ KEY: Gizleme oluyor, silme DEĞİL
├── is_editable: True   # Kullanıcı düzenleyebilir mi?
├── is_searchable: True
├── is_sortable: True
├── order: 1            # Kolon sıralanması
├── lookup_table_id (FK) # Dropdown değerleri için
├── created_at, updated_at
└── is_active: True
```

### DynamicAuditLog Modeli (YENİ)
```python
DynamicAuditLog  ⭐ Parametrelendirme Tarihçesi
├── id (PK)
├── table_id (FK)
├── column_id (FK)
├── action: "COLUMN_CREATE" | "COLUMN_UPDATE" | "COLUMN_DELETE" | "COLUMN_VISIBILITY_TOGGLE"
├── old_value: {...}  # Değişiklik öncesi
├── new_value: {...}  # Değişiklik sonrası
├── description: "Kolon silinmiş: Plaka (plate). Tüm veriler silinmiştir."
├── performed_by: "admin@example.com"
├── ip_address: "192.168.1.1"
├── user_agent: "Mozilla/5.0..."
├── created_at
└── (Salt okunur - sileme yok)
```

---

## 3. Veri Akışı

### Sayfa Yüklendiğinde

```
1. Frontend Component (EntryOperations) Başlar
   ↓
2. useTableConfig Hook'u Çağrılır
   const { columns } = useTableConfig('vehicle_entries')
   ↓
3. configService.fetchTableConfig() Çalışır
   ↓
4. Backend API: GET /api/dynamics/tables/
   (Parametere: name=vehicle_entries)
   ↓
5. DynamicTable.objects.get(name='vehicle_entries')
   ↓
6. Kolon Listesi (is_visible=True, sıralanmış)
   ↓
7. Frontend UI Render Edilir ✅
```

### BusinessSettings'de Kolon Düzenlenmesi

```
1. Admin "Düzenle" Butonuna Tıklar
   ↓
2. Modal Açılır (SuperAdmin kontrolü geçer)
   ↓
3. Kolon Özelliklerini Değiştirir
   (display_name, data_type, order, vb.)
   ↓
4. PATCH /api/dynamics/columns/{id}/
   Veri: { display_name: "Yeni Ad", order: 5 }
   ↓
5. SuperAdmin Kontrolü (is_super_admin() geçer)
   ↓
6. DynamicColumn Güncellenir
   ↓
7. DynamicAuditLog Oluşturulur:
   action: "COLUMN_UPDATE"
   old_value: {...eski değerler...}
   new_value: {...yeni değerler...}
   ↓
8. configService.notifyColumnChange() Çağrılır
   ↓
9. TÜM Açık Sayfalar Yeniden Yüklenir ✅
   (EntryOps, AssignmentOps, LoadingOps, vb.)
```

### Kolon Silinmesi

**Seçenek 1: Soft Delete (Gizleme)**
```
1. Göz İkonuna Tıkla
   ↓
2. PATCH /api/dynamics/columns/{id}/toggle_visibility/
   ↓
3. is_visible: False Ayarlanır
   ↓
4. Veri Silinmez! Veritabanında Kalır
   ↓
5. UI'da Gözükmez Ama Geri Döndürülebilir ✅
   ↓
6. DynamicAuditLog kaydedilir:
   action: "COLUMN_VISIBILITY_TOGGLE"
   description: "Kolon gizlendi: Plaka"
```

**Seçenek 2: Hard Delete (Tamamen Silme)**
```
1. Çöp Kutusu İkonuna Tıkla
   ↓
2. Onay İsteği: "Bu kolon tamamen silinecek ve tüm veriler kaybolacak"
   ↓
3. DELETE /api/dynamics/columns/{id}/
   ↓
4. DynamicColumn Sıradan Silme Yapılır
   ↓
5. DynamicAuditLog kaydedilir:
   action: "COLUMN_DELETE"
   old_value: {...tüm kolon verileri backup...}
   description: "Kolon silinmiş: Plaka (plate). Tüm veriler silinmiştir."
   ↓
6. İlgili Veri Satırlarında Bu Kolon Siler
   (Henüz implement edilmedi - opsiyonel)
   ↓
7. Sayfalar Yeniden Yüklenir
```

---

## 4. SuperAdmin Kontrol Mekanizması

### Teknik Implementasyon

```python
# Backend: views.py
def is_super_admin(user):
    """SuperAdmin kontrolü"""
    if not user.is_authenticated:
        return False
    return user.groups.filter(name='SuperAdmin').exists() or user.is_superuser
```

### Korunan Operasyonlar

| Operasyon | GET | POST | PATCH | DELETE |
|-----------|-----|------|-------|--------|
| Tablo Oluş/Güncelle | ✓ | ✓ | ✓ | ✓ |
| Kolon Oluş/Güncelle | ✓ | ✓ | ✓ | ✓ |
| Kolon Sil | ✓ | - | - | ✓ |
| Görünürlük Aç/Kapat | ✓ | - | ✓ | - |
| Audit Log Oku | ✓ | - | - | - |
| Audit Log Sil | ✗ | ✗ | ✗ | ✗ |

### Frontend: SuperAdmin Kontrolü

```javascript
// BusinessSettings.jsx
useEffect(() => {
  checkSuperAdminStatus();
}, []);

const checkSuperAdminStatus = async () => {
  try {
    const response = await axios.get(`${API_URL}/audit-logs/summary/`);
    setIsSuperAdmin(true);  // Erişebiliyorsa SuperAdmin
  } catch (err) {
    setIsSuperAdmin(false);
  }
};

// Tüm işlemlerde kontrol
if (!isSuperAdmin) {
  return <div>Erişim Reddedildi</div>;
}
```

---

## 5. Audit Tarihçesi Sistemi

### DynamicAuditLog Şeması

```json
{
  "id": 1,
  "table_id": 4,
  "table_name": "vehicle_entries",
  "table_display_name": "Sisteme Giriş İşlemleri",
  "column_id": 11,
  "column_name": "plate",
  "column_display_name": "Plaka",
  "action": "COLUMN_UPDATE",
  "old_value": {
    "display_name": "Araç Plakası",
    "order": 2,
    "data_type": "TEXT"
  },
  "new_value": {
    "display_name": "Plaka",
    "order": 1,
    "data_type": "TEXT"
  },
  "description": "Kolon güncellendi. Değişiklikler: display_name: Araç Plakası → Plaka; order: 2 → 1",
  "performed_by": "ahmet@example.com",
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
  "created_at": "2024-12-11T15:30:45Z"
}
```

### Audit Log Sorguları

```bash
# Belirli bir tablonun tüm işlemleri
GET /api/dynamics/audit-logs/?table_id=4

# Belirli bir kolonun tüm işlemleri
GET /api/dynamics/audit-logs/?column_id=11

# Belirli bir tip işlem
GET /api/dynamics/audit-logs/?action=COLUMN_DELETE

# Belirli kullanıcının işlemleri
GET /api/dynamics/audit-logs/?performed_by=admin@example.com

# Özet bilgi
GET /api/dynamics/audit-logs/summary/
```

---

## 6. Sayfa Konfigürasyonunun Otomatik Yüklenmesi

### Başlangıç Verileri: page_definitions.json

```json
{
  "pages": [
    {
      "name": "vehicle_entries",
      "display_name": "Sisteme Giriş İşlemleri",
      "description": "Araç giriş işlemlerinin...",
      "columns": [
        {
          "name": "plate",
          "display_name": "Plaka",
          "data_type": "TEXT",
          "field_type": "text",
          "is_required": true,
          "is_visible": true,
          "is_editable": true,
          "order": 1
        },
        ...
      ]
    },
    ...
  ]
}
```

### Yükleme Komutu

```bash
python manage.py load_page_definitions
```

### Neler Yapılır?

```
page_definitions.json'ı Oku
  ↓
Her Sayfa İçin:
  ├─ DynamicTable.objects.get_or_create(name)
  └─ Her Kolon İçin:
     └─ DynamicColumn.objects.get_or_create(table, name)
  ↓
Veritabanında Tablolar Oluşturulur/Güncellenir ✅
```

**Önemli:** Komut IDEMPOTENT'dir - birden çok çalıştırıldığında sorun yaşanmaz.

---

## 7. Frontend Entegrasyonu

### BusinessSettings Bileşeni

```javascript
<BusinessSettings />
├── Sayfa Seçim Dropdown
│   ├── Vehicle Entries
│   ├── Assignment Operations
│   └── Loading Operations
├── Kolon Yönetim Tablosu
│   ├── Görünürlük Aç/Kapat (Soft Delete)
│   ├── Düzenle (Edit Modal)
│   └── Sil (Hard Delete)
├── Tarihçe Butonu
│   └── Audit Log Modal
└── Hata/Başarı Mesajları
```

### Sayfa Bileşenleri (EntryOperations, etc.)

```javascript
// Eski (Sorunlu)
const DEFAULT_COLUMNS = [ ... ];  // Hardcoded
export default function EntryOperations() {
  const [columns] = useState(DEFAULT_COLUMNS);
}

// Yeni (Dinamik)
export default function EntryOperations() {
  const { columns, loading } = useTableConfig('vehicle_entries', DEFAULT_COLUMNS);
  // columns BusinessSettings'den otomatik yükleniyor
  // Değişirse otomatik güncelleniyor
}
```

### configService Fonksiyonları

```javascript
// 1. Tablo yapılandırmasını yükle
const columns = await configService.fetchTableConfig('vehicle_entries');
// Döner: [{ key, label, type, editable, order, ... }]

// 2. Tüm tablolar yapılandırması
const allTables = await configService.fetchAllTablesConfig();

// 3. Tam kolon bilgisi (gizliler dahil)
const fullTable = await configService.fetchTableConfigFull('vehicle_entries');

// 4. Değişikliklere abone ol
const unsubscribe = configService.subscribeToColumnChanges(
  'vehicle_entries',
  () => {
    console.log('Kolonlar değişti, yenile!');
    // Bileşeni yeniden render et
  }
);

// 5. Tüm sayfaları bildir
configService.notifyColumnChange(); // Tüm tablolar
configService.notifyColumnChange('vehicle_entries'); // Belirli tablo
```

---

## 8. Veri Entegritesi ve Güvenlik

### Veri Koruma

| Senaryo | Sonuç |
|---------|-------|
| Kolon gizleme (is_visible: false) | Veri Korunur ✅ |
| Kolon silme (delete) | Veri Silinir (Audit Log'da backup var) |
| Tablo silme | Tüm veriler silinir (Migrate gerekir) |
| Column type değiştirme | Eski veri korunur, yeni type uygulanır |

### SQL Seviyesi Güvenlik

```sql
-- is_visible = false olan kolonlar otomatik gizlenir
SELECT * FROM columns WHERE is_visible = TRUE;

-- Silinen kolonlar DynamicAuditLog'da kayıt kalır
SELECT * FROM audit_log WHERE action = 'COLUMN_DELETE';

-- SuperAdmin olmayan kullanıcı işlem yapamaz
-- (Backend'de is_super_admin() kontrolü yapılır)
```

---

## 9. Gelecek Geliştirmeler

### Yapılabilecekler

1. **Yeni Sayfalar Ekleme** (Kod Değiştirmeden)
   ```
   Admin → BusinessSettings → Yeni Sayfa Oluştur
   ```

2. **Kolon Ekle/Çıkart** (Runtime'da)
   ```
   Admin → BusinessSettings → Sayfa Seç → Kolon Ekle
   ```

3. **Kolon Tipleri** (Dinamik)
   ```
   TEXT, FLOAT, DATE, DROPDOWN, STATUS, JSON, ...
   ```

4. **İzin Kontrolleri** (Per-Column)
   ```
   Kolon A: Sadece admin görebilir
   Kolon B: Herkes görebilir ama sadece admin düzenleyebilir
   ```

5. **Export/Import** (Konfigürasyonlar)
   ```
   Export: Tüm sayfa config'ini JSON olarak indir
   Import: JSON'dan sayfa config'ini yükle
   ```

6. **Veri Taşıma** (Kolon Silme Sırasında)
   ```
   Kolon silinmeden önce verileri backup al
   ```

---

## 10. Teknoloji Stack

### Backend
- Django 4.x
- Django REST Framework
- PostgreSQL / SQLite
- Python 3.8+

### Frontend
- React 18.2.0
- Vite (Dev Server)
- TailwindCSS
- Axios
- Lucide Icons

### Veritabanı Modelleri
- DynamicTable (Sayfalar)
- DynamicColumn (Kolonlar)
- DynamicStatus (Statüler)
- DynamicAuditLog (Tarihçe)
- LookupTable / LookupValue (Dropdown Verileri)

---

## 11. İşletim Rehberi

### İlk Kurulum

```bash
# 1. Migration'ları uygula
python manage.py migrate

# 2. Sayfa tanımlarını yükle
python manage.py load_page_definitions

# 3. Backend başlat
python manage.py runserver 0.0.0.0:8000

# 4. Frontend başlat (ayrı terminal)
cd frontend
npm run dev

# 5. Tarayıcıda aç
http://localhost:5173
```

### SuperAdmin Oluşturma

```bash
python manage.py createsuperuser
# Ardından admin group'a ekle:
# Django Admin → Groups → SuperAdmin grubu oluştur
# Kullanıcıyı SuperAdmin grubuna ekle
```

### Kolon Gizleme vs. Silme

```
✅ GİZLE (Soft Delete): is_visible = false
   - Veri korunur
   - Geri açılabilir
   - Audit log'da kayıt kalır

❌ SİL (Hard Delete): DELETE FROM columns
   - Veri silinir
   - Geri alınamaz
   - Audit log'da backup var ama restore otomatik değil
```

---

## 12. Özetleyen Figür

```
Parametrelendirme Yaşam Döngüsü:
┌──────────────┐
│  Page Defs   │ Başlangıçta Yüklenir (1 kere)
│   JSON       │
└──────┬───────┘
       │
       ▼
┌──────────────────────┐
│  DynamicTable        │ Merkezi Kaynak
│  DynamicColumn       │ (Veritabanı)
│  DynamicAuditLog     │
└──────┬───────────────┘
       │
       ├─────────────────────────┬─────────────────────────┐
       │                         │                         │
       ▼                         ▼                         ▼
┌────────────────┐    ┌────────────────┐    ┌────────────────┐
│  BusinessSet   │    │  EntryOps      │    │ AssignmentOps  │
│  (Admin Panel) │    │  (User View)   │    │ (User View)    │
│                │    │                │    │                │
│ ✏️ Düzenle     │◄──►│ Dinamik Kolon  │    │ Dinamik Kolon  │
│ 👁️ Gizle       │    │ Render         │    │ Render         │
│ 🗑️ Sil         │    │                │    │                │
│ 📋 Tarihçe     │    │ useTableConfig │    │ useTableConfig │
└────────────────┘    └────────────────┘    └────────────────┘
       │                      ▲                       ▲
       └──────────┬───────────┴───────────┬──────────┘
                  │                       │
              Notify             Subscribe to Changes
              (Broadcast)        (Listen for Updates)
```

---

**Bu sistem sayesinde:**
- ✅ Tüm sayfalar tek kaynaktan yapılandırılır
- ✅ Parametreler runtime'da değiştirilir (kod değişimi yok)
- ✅ Tüm değişiklikler audit log'da kaydedilir
- ✅ SuperAdmin tarafından kontrol edilir
- ✅ Veri integriteleri korunur
- ✅ Kolaylıkla yeni sayfalar eklenebilir
