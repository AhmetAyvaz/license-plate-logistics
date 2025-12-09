from django.db import models
from django.utils import timezone

class Depot(models.Model):
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=20, unique=True)
    
    def __str__(self):
        return self.name

class WhiteList(models.Model):
    plate = models.CharField(max_length=20, unique=True)
    valid_until = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True)
    
    def __str__(self):
        return self.plate

class VehicleEntry(models.Model):
    STATUS_CHOICES = [
        ('bekleniyor', 'Bekleniyor'),
        ('atamasi_yapildi', 'Ataması Yapıldı'),
        ('yuklendi', 'Yüklendi'),
        ('tamamlandi', 'Tamamlandı'),
    ]

    TRANSACTION_TYPES = [
        ('Giris', 'Hammadde Bırakma'),
        ('Cikis', 'Malzeme Çıkışı'),
    ]

    plate = models.CharField(max_length=20)
    company = models.CharField(max_length=100)
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPES)
    weight_count_target = models.IntegerField(default=2)
    
    # Weights
    empty_weight = models.FloatField(null=True, blank=True)
    full_weight = models.FloatField(null=True, blank=True)
    net_weight = models.FloatField(null=True, blank=True)
    
    # Status & Assignment
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='bekleniyor')
    assigned_depot = models.ForeignKey(Depot, on_delete=models.SET_NULL, null=True, blank=True)
    
    # Timestamps
    entry_time = models.DateTimeField(default=timezone.now)
    assignment_time = models.DateTimeField(null=True, blank=True)
    completion_time = models.DateTimeField(null=True, blank=True)
    
    # Files
    load_order_pdf = models.FileField(upload_to='load_orders/', null=True, blank=True)

    def save(self, *args, **kwargs):
        if self.empty_weight and self.full_weight:
            self.net_weight = abs(self.full_weight - self.empty_weight)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.plate} - {self.status}"

class ActionLog(models.Model):
    user = models.CharField(max_length=100) # Store username for history even if user deleted
    action = models.CharField(max_length=100)
    target_plate = models.CharField(max_length=20, null=True, blank=True)
    details = models.JSONField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

class CameraLog(models.Model):
    """Simulated Camera Data"""
    plate = models.CharField(max_length=20)
    terminal = models.CharField(max_length=100)
    image_url = models.CharField(max_length=255, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)
    weight_read = models.FloatField(null=True, blank=True)

class TableSettings(models.Model):
    table_name = models.CharField(max_length=100, unique=True)
    columns = models.JSONField(default=list) # List of {key, label, visible, order}
    
    def __str__(self):
        return self.table_name
