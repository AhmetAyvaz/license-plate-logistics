from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.forms.models import model_to_dict
from .models import Depot, VehicleEntry, ActionLog, TableSettings
from .serializers import DepotSerializer, VehicleEntrySerializer, ActionLogSerializer, TableSettingsSerializer
import json

class DepotViewSet(viewsets.ModelViewSet):
    queryset = Depot.objects.all()
    serializer_class = DepotSerializer

class VehicleEntryViewSet(viewsets.ModelViewSet):
    queryset = VehicleEntry.objects.all()
    serializer_class = VehicleEntrySerializer

    def perform_create(self, serializer):
        instance = serializer.save()
        self._log_action(instance, 'Oluşturma', None, model_to_dict(instance))

    def perform_update(self, serializer):
        old_instance = self.get_object()
        old_data = model_to_dict(old_instance)
        instance = serializer.save()
        new_data = model_to_dict(instance)
        self._log_action(instance, 'Güncelleme', old_data, new_data)

    def perform_destroy(self, instance):
        old_data = model_to_dict(instance)
        self._log_action(instance, 'Silme', old_data, None)
        instance.delete()

    def _log_action(self, instance, action, old_value, new_value):
        user = "Admin User" # Placeholder
        if self.request and hasattr(self.request, 'user') and self.request.user.is_authenticated:
            user = self.request.user.username
        
        def sanitize(d):
            if not d: return d
            return {k: str(v) for k, v in d.items() if k != 'load_order_pdf'}

        ActionLog.objects.create(
            user=user,
            action=action,
            target_plate=instance.plate,
            details={
                'old_value': sanitize(old_value),
                'new_value': sanitize(new_value)
            }
        )

    @action(detail=True, methods=['post'])
    def assign_depot(self, request, pk=None):
        entry = self.get_object()
        old_data = model_to_dict(entry)
        
        depot_id = request.data.get('depot_id')
        try:
            depot = Depot.objects.get(id=depot_id)
            entry.assigned_depot = depot
            entry.status = 'atamasi_yapildi'
            entry.assignment_time = timezone.now()
            entry.save()
            
            self._log_action(entry, 'Depo Atama', old_data, model_to_dict(entry))
            return Response({'status': 'assigned'})
        except Depot.DoesNotExist:
            return Response({'error': 'Depot not found'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=True, methods=['post'])
    def mark_loaded(self, request, pk=None):
        entry = self.get_object()
        old_data = model_to_dict(entry)
        
        entry.status = 'yuklendi'
        entry.loading_time = timezone.now()
        entry.completion_time = timezone.now()
        entry.save()
        
        self._log_action(entry, 'Yüklendi İşaretleme', old_data, model_to_dict(entry))
        return Response({'status': 'loaded'})

class ActionLogViewSet(viewsets.ModelViewSet):
    queryset = ActionLog.objects.all().order_by('-timestamp')
    serializer_class = ActionLogSerializer

class ReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def plate(self, request):
        plate = request.query_params.get('plate')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        queryset = VehicleEntry.objects.all()
        if plate:
            queryset = queryset.filter(plate__icontains=plate)
        if start_date:
            queryset = queryset.filter(entry_time__date__gte=start_date)
        if end_date:
            queryset = queryset.filter(entry_time__date__lte=end_date)
        serializer = VehicleEntrySerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def daily(self, request):
        date = request.query_params.get('date')
        queryset = VehicleEntry.objects.all()
        if date:
            queryset = queryset.filter(entry_time__date=date)
        serializer = VehicleEntrySerializer(queryset, many=True)
        return Response(serializer.data)
