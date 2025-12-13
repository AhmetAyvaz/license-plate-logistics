from django.db import models
import json

class DynamicTable(models.Model):
    """Dinamik tablo tanımı"""
    name = models.CharField(max_length=100, unique=True, help_text="Tablo adı (örn: vehicle_entries)")
    display_name = models.CharField(max_length=100, help_text="Görüntü adı (örn: Araç Girişleri)")
    description = models.TextField(blank=True)
    
    # Django modeline karşılık gelen model adı (execute_action için kritik)
    base_model_name = models.CharField(
        max_length=100,
        blank=True,
        help_text="Django modeline karşılık gelen sınıf adı (örn: VehicleEntry)"
    )
    
    # Genel sayfa butonlarının görünürlüğü
    show_add_button = models.BooleanField(default=True, help_text="Yeni Kayıt Ekle butonunu göster")
    show_view_settings = models.BooleanField(default=True, help_text="Görünüm Ayarları butonunu göster")
    show_export_buttons = models.BooleanField(default=True, help_text="Dışa Aktar (PDF/Excel) butonlarını göster")
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Dinamik Tablo"
        verbose_name_plural = "Dinamik Tablolar"

    def __str__(self):
        return self.display_name

    def get_columns(self):
        """Bu tabloya ait tüm kolonları döndür"""
        return self.columns.filter(is_active=True).order_by('order')


class DynamicColumn(models.Model):
    """Dinamik kolon tanımı"""
    DATA_TYPE_CHOICES = [
        ('TEXT', 'Metin (VARCHAR)'),
        ('INTEGER', 'Tam Sayı (INT)'),
        ('FLOAT', 'Ondalık Sayı (FLOAT)'),
        ('DATE', 'Tarih (DATE)'),
        ('DATETIME', 'Tarih Saat (DATETIME)'),
        ('BOOLEAN', 'Evet/Hayır (BOOLEAN)'),
        ('STATUS', 'Statü'),
        ('DROPDOWN', 'Açılır Liste (Lookup)'),
        ('JSON', 'JSON'),
    ]

    FIELD_TYPE_CHOICES = [
        ('text', 'Metin'),
        ('number', 'Sayı'),
        ('date', 'Tarih'),
        ('dropdown', 'Açılır Liste'),
        ('checkbox', 'Kontrol Kutusu'),
        ('button', 'Buton'),
    ]

    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='columns')
    name = models.CharField(max_length=100, help_text="Kolon adı (örn: plate)")
    display_name = models.CharField(max_length=100, help_text="Görüntü adı (örn: Plaka)")
    data_type = models.CharField(max_length=20, choices=DATA_TYPE_CHOICES, default='TEXT')
    field_type = models.CharField(max_length=20, choices=FIELD_TYPE_CHOICES, default='text', help_text="UI alan tipi")
    
    # Dropdown özelleştirmesi
    lookup_table = models.ForeignKey('LookupTable', on_delete=models.SET_NULL, null=True, blank=True, help_text="Dropdown değerleri için lookup tablosu")
    
    # Buton özelleştirmesi
    button_action = models.CharField(max_length=100, blank=True, help_text="Buton aksiyonu (delete, edit, vb.)")
    button_label = models.CharField(max_length=50, blank=True, help_text="Buton etiketi")
    button_color = models.CharField(max_length=20, blank=True, help_text="Buton rengi (danger, success, vb.)")
    
    is_required = models.BooleanField(default=False)
    is_visible = models.BooleanField(default=True)
    is_editable = models.BooleanField(default=True, help_text="Kullanıcılar bu alanı düzenleyebilir mi?")
    order = models.IntegerField(default=0)
    is_searchable = models.BooleanField(default=True)
    is_sortable = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order']
        unique_together = ('table', 'name')

    def __str__(self):
        return f"{self.table.name}.{self.name}"


class DynamicStatus(models.Model):
    """Dinamik statü tanımı"""
    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='statuses')
    name = models.CharField(max_length=100, help_text="Statü adı (örn: Aktif)")
    value = models.CharField(max_length=50, help_text="Statü değeri (örn: active)")
    color = models.CharField(max_length=7, default='#cccccc', help_text="HEX renk kodu")
    text_color = models.CharField(max_length=7, default='#000000', help_text="Yazı rengi")
    has_pulse = models.BooleanField(default=False, help_text="Yanıp sönme efekti")
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order']
        unique_together = ('table', 'value')
        verbose_name = "Dinamik Statü"
        verbose_name_plural = "Dinamik Statüler"

    def __str__(self):
        return f"{self.table.name} - {self.name}"


class LookupTable(models.Model):
    """Dropdown/Açılır liste değerleri için lookup tablosu"""
    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='lookup_tables')
    name = models.CharField(max_length=100, help_text="Lookup tablosu adı (örn: Depot, Vehicle Type)")
    display_name = models.CharField(max_length=100, help_text="Görüntü adı")
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('table', 'name')
        verbose_name = "Lookup Tablosu"
        verbose_name_plural = "Lookup Tabloları"

    def __str__(self):
        return f"{self.table.name} - {self.display_name}"


class LookupValue(models.Model):
    """Lookup tablosunun değerleri (depo isimleri, kullanıcı türleri vb.)"""
    lookup_table = models.ForeignKey(LookupTable, on_delete=models.CASCADE, related_name='values')
    value = models.CharField(max_length=100, help_text="Değer (örn: Depo-1)")
    label = models.CharField(max_length=100, help_text="Gösterilen etiket (örn: Depo 1)")
    code = models.CharField(max_length=50, blank=True, help_text="Kod (isteğe bağlı)")
    color = models.CharField(max_length=7, blank=True, help_text="HEX renk kodu (isteğe bağlı)")
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order']
        unique_together = ('lookup_table', 'value')
        verbose_name = "Lookup Değeri"
        verbose_name_plural = "Lookup Değerleri"

    def __str__(self):
        return f"{self.lookup_table.name} - {self.label}"


class DynamicRecord(models.Model):
    """Dinamik tablo verisi"""
    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='records')
    data = models.JSONField(default=dict, help_text="Kolon verileri JSON formatında")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.CharField(max_length=100, blank=True)
    updated_by = models.CharField(max_length=100, blank=True)

    class Meta:
        verbose_name = "Dinamik Kayıt"
        verbose_name_plural = "Dinamik Kayıtlar"

    def __str__(self):
        return f"{self.table.name} - Record {self.id}"


class TableMigrationLog(models.Model):
    """Tablo değişikliklerinin loglanması"""
    OPERATION_CHOICES = [
        ('ADD_COLUMN', 'Kolon Ekleme'),
        ('DELETE_COLUMN', 'Kolon Silme'),
        ('UPDATE_COLUMN', 'Kolon Güncelleme'),
        ('ADD_STATUS', 'Statü Ekleme'),
        ('DELETE_STATUS', 'Statü Silme'),
        ('UPDATE_STATUS', 'Statü Güncelleme'),
    ]

    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='migration_logs')
    operation = models.CharField(max_length=50, choices=OPERATION_CHOICES)
    affected_column = models.ForeignKey(DynamicColumn, on_delete=models.SET_NULL, null=True, blank=True)
    affected_status = models.ForeignKey(DynamicStatus, on_delete=models.SET_NULL, null=True, blank=True)
    old_data = models.JSONField(null=True, blank=True)
    new_data = models.JSONField(null=True, blank=True)
    performed_by = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.table.name} - {self.operation}"


class DynamicAuditLog(models.Model):
    """
    SuperAdmin tarafından yapılan tüm parametre değişikliklerinin tarihçesi.
    Kolon silme, kolon güncelleme, visibility değişiklikleri vb. loglanır.
    Veriler geri dönüş için saklanır.
    """
    ACTION_CHOICES = [
        ('COLUMN_CREATE', 'Kolon Oluşturma'),
        ('COLUMN_UPDATE', 'Kolon Güncelleme'),
        ('COLUMN_DELETE', 'Kolon Silme'),
        ('COLUMN_VISIBILITY_TOGGLE', 'Kolon Görünürlük Değişimi'),
        ('TABLE_CREATE', 'Tablo Oluşturma'),
        ('TABLE_UPDATE', 'Tablo Güncelleme'),
        ('TABLE_DELETE', 'Tablo Silme'),
        ('COLUMN_RESTORE', 'Kolon Geri Yükleme'),
    ]

    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='audit_logs', null=True, blank=True)
    column = models.ForeignKey(DynamicColumn, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    action = models.CharField(max_length=50, choices=ACTION_CHOICES, help_text="Gerçekleştirilen işlem")
    
    # İşlem detayları
    old_value = models.JSONField(null=True, blank=True, help_text="Değişiklik öncesi veri")
    new_value = models.JSONField(null=True, blank=True, help_text="Değişiklik sonrası veri")
    description = models.TextField(blank=True, help_text="İşlem açıklaması")
    
    # Metadata
    performed_by = models.CharField(max_length=100, help_text="İşlemi yapan kullanıcı (SuperAdmin)")
    ip_address = models.CharField(max_length=50, blank=True, help_text="İşlemi yapan IP adresi")
    user_agent = models.TextField(blank=True, help_text="Tarayıcı bilgisi")
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Dinamik Audit Kaydı"
        verbose_name_plural = "Dinamik Audit Kayıtları"
        indexes = [
            models.Index(fields=['-created_at']),
            models.Index(fields=['table', '-created_at']),
            models.Index(fields=['column', '-created_at']),
        ]

    def __str__(self):
        return f"{self.action} - {self.performed_by} - {self.created_at}"


class DynamicAction(models.Model):
    """Dinamik satır içi ve genel sayfa aksiyonları (butonlar)"""
    ACTION_TYPE_CHOICES = [
        ('STATUS_UPDATE', 'Statü Güncelleme'),
        ('DELETE', 'Silme'),
        ('OPEN_DIALOG', 'Dialog Aç'),
        ('API_CALL', 'API Çağrısı'),
        ('EXPORT', 'Dışa Aktar'),
    ]

    table = models.ForeignKey(DynamicTable, on_delete=models.CASCADE, related_name='actions')
    name = models.CharField(max_length=100, help_text="Aksiyon benzersiz adı (örn: APPROVE_VEHICLE)")
    label = models.CharField(max_length=100, help_text="Buton üzerinde görünecek metin")
    action_type = models.CharField(
        max_length=20,
        choices=ACTION_TYPE_CHOICES,
        default='STATUS_UPDATE',
        help_text="Aksiyon türü"
    )
    
    # Hedef alan ve değer
    target_field = models.CharField(
        max_length=100,
        blank=True,
        help_text="Güncelleme yapılacak alan adı (örn: status)"
    )
    target_value = models.CharField(
        max_length=100,
        blank=True,
        help_text="STATUS_UPDATE'de atanacak yeni değer (örn: approved)"
    )
    
    # Görünürlük şartları
    required_status = models.CharField(
        max_length=100,
        blank=True,
        help_text="Butonun görünmesi için satırın hangi statüde olması gerektiği"
    )
    
    # Buton özellikleri
    is_row_action = models.BooleanField(
        default=True,
        help_text="True ise satır içi buton, False ise genel sayfa buton"
    )
    button_color = models.CharField(
        max_length=50,
        default='bg-blue-500',
        help_text="Tailwind CSS sınıfı (örn: bg-blue-500, bg-green-500)"
    )
    button_icon = models.CharField(
        max_length=50,
        blank=True,
        help_text="Lucide React ikon adı (örn: Check, Trash2, Info)"
    )
    
    # Sıralama ve durum
    order = models.IntegerField(default=0, help_text="Butonun İşlemler kolonundaki sırası")
    is_active = models.BooleanField(default=True)
    
    # Dialog konfigürasyonu
    dialog_config = models.JSONField(
        null=True,
        blank=True,
        help_text="OPEN_DIALOG türü için form alanları ve yapısı"
    )
    
    # API çağrısı konfigürasyonu
    api_endpoint = models.CharField(
        max_length=255,
        blank=True,
        help_text="API_CALL türü için çağrılacak endpoint (örn: /api/custom/send-email/)"
    )
    
    # Onay gerektirme
    requires_confirmation = models.BooleanField(
        default=False,
        help_text="Aksiyon yürütülmeden önce onay diyaloğu göster"
    )
    confirmation_message = models.TextField(
        blank=True,
        help_text="Onay diyaloğunda gösterilecek mesaj"
    )
    
    # Audit ve zaman damgası
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.CharField(max_length=100, blank=True)
    updated_by = models.CharField(max_length=100, blank=True)

    class Meta:
        ordering = ['order']
        unique_together = ('table', 'name')
        verbose_name = "Dinamik Aksiyon"
        verbose_name_plural = "Dinamik Aksiyonlar"
        indexes = [
            models.Index(fields=['table', 'is_active']),
            models.Index(fields=['table', 'is_row_action']),
        ]

    def __str__(self):
        return f"{self.table.display_name} - {self.label}"

