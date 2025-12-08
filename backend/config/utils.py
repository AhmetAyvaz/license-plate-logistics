import os
from django.core.mail import send_mail
from django.conf import settings
from django.http import HttpResponse
from io import BytesIO

def generate_load_order_pdf(entry):
    """
    Generates a PDF for the load order.
    Uses ReportLab if available, otherwise returns a mock.
    """
    try:
        from reportlab.pdfgen import canvas
        from reportlab.lib.pagesizes import A4
        
        buffer = BytesIO()
        p = canvas.Canvas(buffer, pagesize=A4)
        
        # Header
        p.setFont("Helvetica-Bold", 16)
        p.drawString(100, 800, "YÜKLEME EMRİ / LOAD ORDER")
        
        # Content
        p.setFont("Helvetica", 12)
        y = 750
        p.drawString(100, y, f"Firma: {entry.company}")
        y -= 20
        p.drawString(100, y, f"Plaka: {entry.plate}")
        y -= 20
        p.drawString(100, y, f"İşlem Türü: {entry.transaction_type}")
        y -= 20
        p.drawString(100, y, f"Depo: {entry.assigned_depot.name if entry.assigned_depot else 'Atanmadı'}")
        y -= 20
        p.drawString(100, y, f"Tarih: {entry.entry_time.strftime('%Y-%m-%d %H:%M')}")
        
        p.showPage()
        p.save()
        
        buffer.seek(0)
        return buffer.getvalue()
        
    except ImportError:
        return b"%PDF-1.4 Mock PDF Content"

def send_notification_email(subject, message, recipient_list):
    """
    Sends an email notification.
    """
    try:
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            recipient_list,
            fail_silently=False,
        )
        return True
    except Exception as e:
        print(f"Email sending failed: {e}")
        return False
