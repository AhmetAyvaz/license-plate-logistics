from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny
from core.models import Role, UserProfile, SystemParameter
from logistics.models import Depot, WhiteList, VehicleEntry, ActionLog
from .serializers import *
from django.utils import timezone
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from dynamics.models import DynamicTable, DynamicColumn
from dynamics.button_constants import AVAILABLE_BUTTONS, DEFAULT_TABLE_BUTTONS


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """Token-based login endpoint"""
    username = request.data.get('username')
    password = request.data.get('password')

    if not username or not password:
        return Response(
            {'detail': 'Kullanıcı adı ve şifre gereklidir'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Kullanıcıyı authenticate et
    user = authenticate(username=username, password=password)
    if user is None:
        return Response(
            {'detail': 'Geçersiz kullanıcı adı veya şifre'},
            status=status.HTTP_401_UNAUTHORIZED
        )

    # Token oluştur veya mevcut olanı al
    token, created = Token.objects.get_or_create(user=user)

    # SuperAdmin kontrolü
    is_super_admin = user.groups.filter(name='SuperAdmin').exists() or user.is_superuser

    return Response({
        'token': token.key,
        'user_id': user.id,
        'username': user.username,
        'email': user.email,
        'is_superuser': user.is_superuser,
        'is_super_admin': is_super_admin,
        'message': 'Giriş başarılı'
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
def logout_view(request):
    """Token-based logout endpoint"""
    try:
        request.user.auth_token.delete()
        return Response({'message': 'Çıkış başarılı'}, status=status.HTTP_200_OK)
    except:
        return Response({'detail': 'Token bulunamadı'}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
def get_current_user(request):
    """Mevcut kullanıcı bilgisini döner"""
    if not request.user.is_authenticated:
        return Response(
            {'detail': 'Kimlik doğrulaması gerekli'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    user = request.user
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'is_superuser': user.is_superuser,
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def table_config_view(request):
    """
    Dinamik tablo konfigürasyonunu döner.
    Query: ?table_name=vehicle_entries
    """
    table_name = request.query_params.get('table_name')
    
    if not table_name:
        return Response(
            {'detail': 'table_name parametresi gereklidir'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Tablo bilgisini getir
        table = DynamicTable.objects.get(name=table_name)
        
        # Sadece visible kolonları getir
        columns = DynamicColumn.objects.filter(
            table=table,
            is_visible=True
        ).order_by('order').values(
            'id',
            'name',
            'display_name',
            'data_type',
            'field_type',
            'order',
            'is_searchable',
            'is_sortable',
            'is_editable',
            'button_action',
            'button_label',
            'button_color'
        )
        
        return Response({
            'table_name': table.name,
            'display_name': table.display_name,
            'columns': list(columns),
            'total_columns': len(list(columns))
        }, status=status.HTTP_200_OK)
        
    except DynamicTable.DoesNotExist:
        return Response(
            {'detail': f'Tablo "{table_name}" bulunamadı'},
            status=status.HTTP_404_NOT_FOUND
        )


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


@api_view(['GET'])
@permission_classes([AllowAny])
def available_buttons_view(request):
    """
    Sistemde kullanılabilecek tüm butonları döner.
    """
    return Response({
        'buttons': list(AVAILABLE_BUTTONS.values())
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([AllowAny])
def table_buttons_view(request):
    """
    Belirtilen tablo için yapılandırılmış butonları döner.
    Query: ?table_name=vehicle_entries
    """
    table_name = request.query_params.get('table_name')
    
    if not table_name:
        return Response(
            {'detail': 'table_name parametresi gereklidir'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Tablo bilgisini getir
        table = DynamicTable.objects.get(name=table_name)
        
        # işlemler kolonu bul
        işlemler_col = table.columns.filter(name='işlemler').first()
        
        if not işlemler_col or not işlemler_col.button_color:
            # Eğer henüz yapılandırılmamışsa varsayılan butonları döner
            default_button_ids = DEFAULT_TABLE_BUTTONS.get(table_name, [])
            buttons = [AVAILABLE_BUTTONS[btn_id] for btn_id in default_button_ids if btn_id in AVAILABLE_BUTTONS]
            return Response({
                'table_name': table.name,
                'display_name': table.display_name,
                'buttons': buttons,
                'is_configured': False
            }, status=status.HTTP_200_OK)
        
        import json
        buttons = json.loads(işlemler_col.button_color)
        
        return Response({
            'table_name': table.name,
            'display_name': table.display_name,
            'buttons': buttons,
            'is_configured': True
        }, status=status.HTTP_200_OK)
        
    except DynamicTable.DoesNotExist:
        return Response(
            {'detail': f'Tablo "{table_name}" bulunamadı'},
            status=status.HTTP_404_NOT_FOUND
        )
