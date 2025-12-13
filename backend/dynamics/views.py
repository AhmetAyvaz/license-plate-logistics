from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.contrib.auth.models import User
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

from .models import DynamicTable, DynamicColumn, DynamicStatus, DynamicRecord, TableMigrationLog, LookupTable, LookupValue, DynamicAuditLog, DynamicAction
from .serializers import (
    DynamicTableSerializer, DynamicColumnSerializer, DynamicStatusSerializer,
    DynamicRecordSerializer, TableMigrationLogSerializer, LookupTableSerializer, LookupValueSerializer,
    DynamicAuditLogSerializer, DynamicActionSerializer
)


def is_super_admin(user):
    """SuperAdmin kontrol - Only users in 'SuperAdmin' group can modify parameters"""
    if not user.is_authenticated:
        return False
    return user.groups.filter(name='SuperAdmin').exists() or user.is_superuser


class DynamicTableViewSet(viewsets.ModelViewSet):
    queryset = DynamicTable.objects.all()
    serializer_class = DynamicTableSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def columns(self, request, pk=None):
        table = self.get_object()
        columns = table.columns.filter(is_active=True).order_by('order')
        serializer = DynamicColumnSerializer(columns, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def statuses(self, request, pk=None):
        table = self.get_object()
        statuses = table.statuses.filter(is_active=True).order_by('order')
        serializer = DynamicStatusSerializer(statuses, many=True)
        return Response(serializer.data)


class DynamicColumnViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    queryset = DynamicColumn.objects.all()
    serializer_class = DynamicColumnSerializer

    def create(self, request, *args, **kwargs):
        """Kolon oluşturma - SuperAdmin only"""
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Parametreleri değiştirmek için SuperAdmin olmanız gerekir.'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().create(request, *args, **kwargs)

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        """Yeni kolon ekleme"""
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Parametreleri değiştirmek için SuperAdmin olmanız gerekir.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)

        # Audit log kaydı
        column = serializer.instance
        DynamicAuditLog.objects.create(
            table=column.table,
            column=column,
            action='COLUMN_CREATE',
            new_value=DynamicColumnSerializer(column).data,
            description=f"Yeni kolon oluşturuldu: {column.display_name}",
            performed_by=request.user.username or 'system',
            ip_address=self.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')
        )

        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        """Kolon güncelleme"""
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Parametreleri değiştirmek için SuperAdmin olmanız gerekir.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        old_data = DynamicColumnSerializer(instance).data

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        # Audit log kaydı
        new_data = DynamicColumnSerializer(instance).data
        changes = self._get_changes(old_data, new_data)
        
        DynamicAuditLog.objects.create(
            table=instance.table,
            column=instance,
            action='COLUMN_UPDATE',
            old_value=old_data,
            new_value=new_data,
            description=f"Kolon güncellendi. Değişiklikler: {changes}",
            performed_by=request.user.username or 'system',
            ip_address=self.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')
        )

        return Response(serializer.data)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        """Kolon silme"""
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Parametreleri değiştirmek için SuperAdmin olmanız gerekir.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        instance = self.get_object()
        table = instance.table
        old_data = DynamicColumnSerializer(instance).data

        # Audit log kaydı
        DynamicAuditLog.objects.create(
            table=table,
            column=instance,
            action='COLUMN_DELETE',
            old_value=old_data,
            description=f"Kolon silinmiş: {instance.display_name} ({instance.name}). Tüm veriler silinmiştir.",
            performed_by=request.user.username or 'system',
            ip_address=self.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')
        )

        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['patch'], permission_classes=[IsAuthenticated])
    @transaction.atomic
    def toggle_visibility(self, request, pk=None):
        """Kolon görünürlüğünü aç/kapat (veri silinmez)"""
        logger.info(f"[toggle_visibility] Başlıyor - User: {request.user.username}, Column ID: {pk}, Request data: {request.data}")
        
        if not is_super_admin(request.user):
            logger.warning(f"[toggle_visibility] Yetkisiz erişim - User: {request.user.username} SuperAdmin değil")
            return Response(
                {'detail': 'Parametreleri değiştirmek için SuperAdmin olmanız gerekir.'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        column = self.get_object()
        old_visibility = column.is_visible
        new_visibility = request.data.get('is_visible', not column.is_visible)
        
        logger.info(f"[toggle_visibility] Değişim - Column: {column.display_name}, Old: {old_visibility}, New: {new_visibility}")
        
        column.is_visible = new_visibility
        column.save()
        
        logger.info(f"[toggle_visibility] Database kaydı başarılı - Column ID: {column.id}, is_visible: {column.is_visible}")

        # Audit log kaydı
        audit_log = DynamicAuditLog.objects.create(
            table=column.table,
            column=column,
            action='COLUMN_VISIBILITY_TOGGLE',
            old_value={'is_visible': old_visibility},
            new_value={'is_visible': new_visibility},
            description=f"Kolon görünürlüğü {'gizlendi' if not new_visibility else 'gösterildi'}: {column.display_name}",
            performed_by=request.user.username or 'system',
            ip_address=self.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', '')
        )
        
        logger.info(f"[toggle_visibility] Audit log kaydı başarılı - Audit ID: {audit_log.id}")

        response_data = {
            'id': column.id,
            'is_visible': column.is_visible,
            'message': f"Kolon {'gizlendi' if not new_visibility else 'gösterildi'}"
        }
        
        logger.info(f"[toggle_visibility] ✅ Başarılı - Response: {response_data}")
        
        return Response(response_data)

    def get_client_ip(self, request):
        """İstemci IP adresini al"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    def _get_changes(self, old_data, new_data):
        """İki dict arasındaki değişiklikleri karşılaştır"""
        changes = []
        for key in set(list(old_data.keys()) + list(new_data.keys())):
            if old_data.get(key) != new_data.get(key):
                changes.append(f"{key}: {old_data.get(key)} → {new_data.get(key)}")
        return "; ".join(changes)


class DynamicStatusViewSet(viewsets.ModelViewSet):
    queryset = DynamicStatus.objects.all()
    serializer_class = DynamicStatusSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        """Yeni statü ekleme"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)

        # Migration log kaydı
        status_obj = serializer.instance
        TableMigrationLog.objects.create(
            table=status_obj.table,
            operation='ADD_STATUS',
            affected_status=status_obj,
            new_data=DynamicStatusSerializer(status_obj).data,
            performed_by=request.user.username or 'system'
        )

        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        """Statü güncelleme"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        old_data = DynamicStatusSerializer(instance).data

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        # Migration log kaydı
        TableMigrationLog.objects.create(
            table=instance.table,
            operation='UPDATE_STATUS',
            affected_status=instance,
            old_data=old_data,
            new_data=DynamicStatusSerializer(instance).data,
            performed_by=request.user.username or 'system'
        )

        return Response(serializer.data)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        """Statü silme"""
        instance = self.get_object()
        table = instance.table

        # Migration log kaydı
        TableMigrationLog.objects.create(
            table=table,
            operation='DELETE_STATUS',
            affected_status=instance,
            old_data=DynamicStatusSerializer(instance).data,
            performed_by=request.user.username or 'system'
        )

        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DynamicRecordViewSet(viewsets.ModelViewSet):
    queryset = DynamicRecord.objects.all()
    serializer_class = DynamicRecordSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = DynamicRecord.objects.all()
        # Support both 'table' and 'table_id' parameter names
        table_id = self.request.query_params.get('table_id') or self.request.query_params.get('table')
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user.username or 'system')

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user.username or 'system')


class TableMigrationLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TableMigrationLog.objects.all()
    serializer_class = TableMigrationLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = TableMigrationLog.objects.all()
        table_id = self.request.query_params.get('table_id')
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        return queryset


class LookupTableViewSet(viewsets.ModelViewSet):
    queryset = LookupTable.objects.all()
    serializer_class = LookupTableSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LookupTable.objects.all()
        table_id = self.request.query_params.get('table_id')
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        return queryset

    @action(detail=True, methods=['get'])
    def values(self, request, pk=None):
        lookup_table = self.get_object()
        values = lookup_table.values.filter(is_active=True).order_by('order')
        serializer = LookupValueSerializer(values, many=True)
        return Response(serializer.data)


class LookupValueViewSet(viewsets.ModelViewSet):
    queryset = LookupValue.objects.all()
    serializer_class = LookupValueSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LookupValue.objects.all()
        lookup_table_id = self.request.query_params.get('lookup_table_id')
        if lookup_table_id:
            queryset = queryset.filter(lookup_table_id=lookup_table_id)
        return queryset

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        """Yeni lookup değeri ekleme"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        """Lookup değerini güncelleme"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(serializer.data)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        """Lookup değerini silme"""
        self.perform_destroy(self.get_object())
        return Response(status=status.HTTP_204_NO_CONTENT)


class DynamicAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """
    SuperAdmin tarafından yapılan tüm parametrelendirme işlemlerinin tarihçesi.
    Bu endpoint salt okunurdur (ReadOnly) - silme veya düzenlemesine izin verilmez.
    """
    queryset = DynamicAuditLog.objects.all()
    serializer_class = DynamicAuditLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Sadece SuperAdmin'ler audit logları görebilir"""
        if not is_super_admin(self.request.user):
            return DynamicAuditLog.objects.none()
        
        queryset = DynamicAuditLog.objects.all()
        
        # Filtreleme seçenekleri
        table_id = self.request.query_params.get('table_id')
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        
        column_id = self.request.query_params.get('column_id')
        if column_id:
            queryset = queryset.filter(column_id=column_id)
        
        action = self.request.query_params.get('action')
        if action:
            queryset = queryset.filter(action=action)
        
        performed_by = self.request.query_params.get('performed_by')
        if performed_by:
            queryset = queryset.filter(performed_by=performed_by)
        
        return queryset.order_by('-created_at')

    @action(detail=False, methods=['get'])
    def by_table(self, request):
        """Belirli bir tablonun audit loglarını getir"""
        table_id = request.query_params.get('table_id')
        if not table_id:
            return Response(
                {'detail': 'table_id parametresi gereklidir'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Sadece SuperAdmin audit logları görebilir'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        logs = DynamicAuditLog.objects.filter(table_id=table_id).order_by('-created_at')
        serializer = self.get_serializer(logs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def by_column(self, request):
        """Belirli bir kolonun audit loglarını getir"""
        column_id = request.query_params.get('column_id')
        if not column_id:
            return Response(
                {'detail': 'column_id parametresi gereklidir'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Sadece SuperAdmin audit logları görebilir'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        logs = DynamicAuditLog.objects.filter(column_id=column_id).order_by('-created_at')
        serializer = self.get_serializer(logs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Audit log özetini getir"""
        if not is_super_admin(request.user):
            return Response(
                {'detail': 'Sadece SuperAdmin audit loglarını görebilir'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        total_logs = DynamicAuditLog.objects.count()
        actions = DynamicAuditLog.objects.values('action').distinct().count()
        performed_by = DynamicAuditLog.objects.values('performed_by').distinct().count()
        
        return Response({
            'total_logs': total_logs,
            'unique_actions': actions,
            'unique_users': performed_by,
            'last_action': DynamicAuditLog.objects.first().created_at if DynamicAuditLog.objects.exists() else None
        })


class DynamicActionViewSet(viewsets.ModelViewSet):
    """Dinamik aksiyon (buton) yönetimi"""
    queryset = DynamicAction.objects.all()
    serializer_class = DynamicActionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = DynamicAction.objects.filter(is_active=True)
        table_id = self.request.query_params.get('table_id') or self.request.query_params.get('table')
        is_row_action = self.request.query_params.get('is_row_action')
        
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        if is_row_action is not None:
            queryset = queryset.filter(is_row_action=is_row_action.lower() == 'true')
        
        return queryset.order_by('order')

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user.username or 'system')

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user.username or 'system')

    @action(detail=False, methods=['post'])
    def execute_action(self, request):
        """
        Aksiyonu yürüt
        
        POST /api/dynamics/actions/execute_action/
        {
            "table_name": "VehicleEntry",  # DynamicTable.name
            "row_id": 123,
            "action_name": "APPROVE_VEHICLE"
        }
        """
        from django.apps import apps
        from django.db import transaction
        
        table_name = request.data.get('table_name')
        row_id = request.data.get('row_id')
        action_name = request.data.get('action_name')
        
        if not all([table_name, row_id, action_name]):
            return Response(
                {'detail': 'table_name, row_id ve action_name gereklidir'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            # Dinamik tablo bulunuz
            dynamic_table = DynamicTable.objects.get(name=table_name)
            
            # Aksiyon tanımını bul
            action = DynamicAction.objects.get(
                table=dynamic_table,
                name=action_name,
                is_active=True
            )
            
            with transaction.atomic():
                # Aksiyon türüne göre işle
                if action.action_type == 'STATUS_UPDATE':
                    return self._execute_status_update(
                        dynamic_table, row_id, action, request.user
                    )
                elif action.action_type == 'DELETE':
                    return self._execute_delete(
                        dynamic_table, row_id, action, request.user
                    )
                elif action.action_type == 'API_CALL':
                    return self._execute_api_call(action, row_id, request)
                else:
                    return Response(
                        {'detail': f'Aksiyon türü {action.action_type} desteklenmiyor'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
        
        except DynamicTable.DoesNotExist:
            return Response(
                {'detail': f'Tablo {table_name} bulunamadı'},
                status=status.HTTP_404_NOT_FOUND
            )
        except DynamicAction.DoesNotExist:
            return Response(
                {'detail': f'Aksiyon {action_name} bulunamadı'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'detail': f'Hata: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _execute_status_update(self, dynamic_table, row_id, action, user):
        """Statü güncelleme aksiyonunu yürüt"""
        from django.apps import apps
        from django.core.exceptions import ObjectDoesNotExist
        
        try:
            # Django modelini bul
            model_name = dynamic_table.base_model_name
            model_class = None
            
            if model_name:
                try:
                    model_class = apps.get_model('dynamics', model_name)
                except LookupError:
                    # Model bulunamazsa, DynamicRecord kullan
                    model_class = None
            
            # Eğer Django modeli yoksa, DynamicRecord'den güncelle
            if not model_class:
                record = DynamicRecord.objects.get(id=row_id, table=dynamic_table)
                old_data = record.data.copy()
                
                record.data[action.target_field] = action.target_value
                record.save()
                
                # Audit log
                DynamicAuditLog.objects.create(
                    table=dynamic_table,
                    action=f'ACTION_{action.name}',
                    old_value=old_data,
                    new_value=record.data,
                    description=f"Aksiyon {action.label} yürütüldü",
                    performed_by=user.username or 'system',
                    ip_address=self._get_client_ip(self.request),
                    user_agent=self.request.META.get('HTTP_USER_AGENT', '')
                )
                
                return Response({
                    'success': True,
                    'message': f'{action.label} işlemi başarıyla tamamlandı',
                    'updated_record': DynamicRecordSerializer(record).data
                })
            else:
                # Django modeli güncelle
                obj = model_class.objects.get(id=row_id)
                old_value = getattr(obj, action.target_field)
                setattr(obj, action.target_field, action.target_value)
                obj.save()
                
                # Audit log
                DynamicAuditLog.objects.create(
                    table=dynamic_table,
                    action=f'ACTION_{action.name}',
                    old_value={action.target_field: old_value},
                    new_value={action.target_field: action.target_value},
                    description=f"Aksiyon {action.label} yürütüldü",
                    performed_by=user.username or 'system',
                    ip_address=self._get_client_ip(self.request),
                    user_agent=self.request.META.get('HTTP_USER_AGENT', '')
                )
                
                return Response({
                    'success': True,
                    'message': f'{action.label} işlemi başarıyla tamamlandı'
                })
        
        except Exception as e:
            return Response(
                {'detail': f'Statü güncellemesi başarısız: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

    def _execute_delete(self, dynamic_table, row_id, action, user):
        """Silme aksiyonunu yürüt (Soft Delete)"""
        try:
            record = DynamicRecord.objects.get(id=row_id, table=dynamic_table)
            
            # Soft delete: status alanını 'deleted' olarak işaretle
            old_data = record.data.copy()
            record.data['deleted'] = True
            record.data['deleted_at'] = str(datetime.now())
            record.data['deleted_by'] = user.username or 'system'
            record.save()
            
            # Audit log
            DynamicAuditLog.objects.create(
                table=dynamic_table,
                action='SOFT_DELETE',
                old_value=old_data,
                new_value=record.data,
                description=f"Kayıt {action.label} ile silinmiştir",
                performed_by=user.username or 'system',
                ip_address=self._get_client_ip(self.request),
                user_agent=self.request.META.get('HTTP_USER_AGENT', '')
            )
            
            return Response({
                'success': True,
                'message': f'{action.label} işlemi başarıyla tamamlandı'
            })
        
        except Exception as e:
            return Response(
                {'detail': f'Silme başarısız: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )

    def _execute_api_call(self, action, row_id, request):
        """Dış API çağrısını yürüt"""
        import requests
        
        try:
            if not action.api_endpoint:
                return Response(
                    {'detail': 'API endpoint tanımlı değil'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Harici API çağrısı
            payload = {'row_id': row_id, 'user': request.user.username}
            response = requests.post(action.api_endpoint, json=payload)
            
            if response.status_code == 200:
                return Response({
                    'success': True,
                    'message': f'{action.label} işlemi başarıyla tamamlandı',
                    'api_response': response.json()
                })
            else:
                return Response(
                    {'detail': f'API çağrısı başarısız: {response.text}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        except Exception as e:
            return Response(
                {'detail': f'API çağrısı sırasında hata: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _get_client_ip(self, request):
        """İstemci IP adresini al"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

