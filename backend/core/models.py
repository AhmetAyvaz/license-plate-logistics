from django.db import models
from django.contrib.auth.models import User

class Role(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    permissions = models.JSONField(default=list) # List of UI keys allowed
    # Mesajlaşma izinleri (whitelist: kimin kimleriyle mesajlaşabileceği)
    # Format: {"user_id": [allowed_user_ids]} - null ise herkesin tümüyle mesajlaşabilir
    messaging_permissions = models.JSONField(default=dict, blank=True, help_text="Mesajlaşma izinleri")

    def __str__(self):
        return self.name

class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.ForeignKey(Role, on_delete=models.SET_NULL, null=True, blank=True)
    phone = models.CharField(max_length=20, blank=True)

    def __str__(self):
        return self.user.username

class SystemParameter(models.Model):
    """
    Stores dynamic UI configuration.
    key: e.g., 'table_columns_entry'
    value: JSON definition of columns
    """
    key = models.CharField(max_length=100, unique=True)
    value = models.JSONField()
    description = models.TextField(blank=True)

    def __str__(self):
        return self.key


class Message(models.Model):
    """Mesajlaşma modeli"""
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages', help_text="Mesajı gönderen")
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages', help_text="Mesajı alan")
    content = models.TextField(help_text="Mesaj içeriği")
    is_read = models.BooleanField(default=False, help_text="Okundu mu?")
    
    # Gönderen tarafında silinmiş mi
    sender_deleted = models.BooleanField(default=False, help_text="Gönderen silmiş mi?")
    # Alan tarafında silinmiş mi
    recipient_deleted = models.BooleanField(default=False, help_text="Alan silmiş mi?")
    
    created_at = models.DateTimeField(auto_now_add=True, help_text="Gönderim zamanı")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Mesaj"
        verbose_name_plural = "Mesajlar"
        indexes = [
            models.Index(fields=['sender', 'recipient']),
            models.Index(fields=['recipient', 'is_read']),
        ]

    def __str__(self):
        return f"{self.sender.username} → {self.recipient.username}: {self.content[:50]}"
