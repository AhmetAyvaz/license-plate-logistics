from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from core.models import Role, UserProfile, SystemParameter
from logistics.models import Depot, WhiteList, VehicleEntry, ActionLog
from .serializers import *
from django.utils import timezone
from django.contrib.auth.models import User

class SystemParameterViewSet(viewsets.ModelViewSet):
    queryset = SystemParameter.objects.all()
    serializer_class = SystemParameterSerializer
    lookup_field = 'key'

class TableSettingsViewSet(viewsets.ModelViewSet):
    from logistics.models import TableSettings
    queryset = TableSettings.objects.all()
    serializer_class = TableSettingsSerializer
    lookup_field = 'table_name'

from .utils import generate_load_order_pdf, send_notification_email
from django.core.files.base import ContentFile

class VehicleEntryViewSet(viewsets.ModelViewSet):
    queryset = VehicleEntry.objects.all().order_by('-entry_time')
    serializer_class = VehicleEntrySerializer

    @action(detail=True, methods=['post'])
    def assign_depot(self, request, pk=None):
        entry = self.get_object()
        depot_id = request.data.get('depot_id')
        if not depot_id:
            return Response({'error': 'Depot ID required'}, status=400)
        
        entry.assigned_depot_id = depot_id
        entry.status = 'atamasi_yapildi'
        entry.assignment_time = timezone.now()
        
        # Generate PDF
        pdf_content = generate_load_order_pdf(entry)
        entry.load_order_pdf.save(f"load_order_{entry.plate}_{entry.id}.pdf", ContentFile(pdf_content), save=False)
        
        entry.save()
        
        # Send Email
        send_notification_email(
            f"Depo Ataması: {entry.plate}",
            f"Araç {entry.plate}, {entry.assigned_depot.name} deposuna atanmıştır.",
            ['operator@factory.com'] # Should be dynamic based on user settings
        )
        
        return Response(self.get_serializer(entry).data)

    @action(detail=True, methods=['post'])
    def mark_loaded(self, request, pk=None):
        entry = self.get_object()
        entry.status = 'yuklendi'
        entry.save()
        
        send_notification_email(
            f"Yükleme Tamamlandı: {entry.plate}",
            f"Araç {entry.plate} yükleme işlemini tamamlamıştır.",
            ['logistics@factory.com']
        )
        
        return Response(self.get_serializer(entry).data)

class DepotViewSet(viewsets.ModelViewSet):
    queryset = Depot.objects.all()
    serializer_class = DepotSerializer

class WhiteListViewSet(viewsets.ModelViewSet):
    queryset = WhiteList.objects.all()
    serializer_class = WhiteListSerializer

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer

    @action(detail=False, methods=['get'])
    def current(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)

class DashboardStatsView(viewsets.ViewSet):
    def list(self, request):
        today = timezone.now().date()
        total_entries = VehicleEntry.objects.count()
        completed = VehicleEntry.objects.filter(status='tamamlandi').count()
        # Simulated unauthorized entries for now
        unauthorized = 2 
        wrong_depot = 1
        
        return Response({
            'total_entries': total_entries,
            'completed': completed,
            'unauthorized': unauthorized,
            'wrong_depot': wrong_depot
        })

class PlateReportView(viewsets.ReadOnlyModelViewSet):
    queryset = VehicleEntry.objects.all()
    serializer_class = VehicleEntrySerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        plate = self.request.query_params.get('plate')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if plate:
            queryset = queryset.filter(plate__icontains=plate)
        if start_date:
            queryset = queryset.filter(entry_time__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(entry_time__date__lte=end_date)
            
        return queryset

class DailyReportView(viewsets.ReadOnlyModelViewSet):
    queryset = VehicleEntry.objects.filter(status='tamamlandi')
    serializer_class = VehicleEntrySerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        date = self.request.query_params.get('date', timezone.now().date())
        return queryset.filter(entry_time__date=date)

class UserReportView(viewsets.ReadOnlyModelViewSet):
    queryset = ActionLog.objects.all().order_by('-timestamp')
    serializer_class = ActionLogSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        username = self.request.query_params.get('username')
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if username:
            queryset = queryset.filter(user__icontains=username)
            
        if start_date:
            queryset = queryset.filter(timestamp__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(timestamp__date__lte=end_date)
            
        return queryset
