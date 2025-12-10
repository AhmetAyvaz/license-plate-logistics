from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from .models import DynamicTable, DynamicColumn, DynamicStatus, DynamicRecord, TableMigrationLog, LookupTable, LookupValue
from .serializers import (
    DynamicTableSerializer, DynamicColumnSerializer, DynamicStatusSerializer,
    DynamicRecordSerializer, TableMigrationLogSerializer, LookupTableSerializer, LookupValueSerializer
)


class DynamicTableViewSet(viewsets.ModelViewSet):
    queryset = DynamicTable.objects.all()
    serializer_class = DynamicTableSerializer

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
    queryset = DynamicColumn.objects.all()
    serializer_class = DynamicColumnSerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        """Yeni kolon ekleme"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)

        # Migration log kaydı
        column = serializer.instance
        TableMigrationLog.objects.create(
            table=column.table,
            operation='ADD_COLUMN',
            affected_column=column,
            new_data=DynamicColumnSerializer(column).data,
            performed_by=request.user.username or 'system'
        )

        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        """Kolon güncelleme"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        old_data = DynamicColumnSerializer(instance).data

        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        # Migration log kaydı
        TableMigrationLog.objects.create(
            table=instance.table,
            operation='UPDATE_COLUMN',
            affected_column=instance,
            old_data=old_data,
            new_data=DynamicColumnSerializer(instance).data,
            performed_by=request.user.username or 'system'
        )

        return Response(serializer.data)

    @transaction.atomic
    def destroy(self, request, *args, **kwargs):
        """Kolon silme"""
        instance = self.get_object()
        table = instance.table

        # Migration log kaydı
        TableMigrationLog.objects.create(
            table=table,
            operation='DELETE_COLUMN',
            affected_column=instance,
            old_data=DynamicColumnSerializer(instance).data,
            performed_by=request.user.username or 'system'
        )

        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


class DynamicStatusViewSet(viewsets.ModelViewSet):
    queryset = DynamicStatus.objects.all()
    serializer_class = DynamicStatusSerializer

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

    def get_queryset(self):
        queryset = DynamicRecord.objects.all()
        table_id = self.request.query_params.get('table_id')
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

    def get_queryset(self):
        queryset = TableMigrationLog.objects.all()
        table_id = self.request.query_params.get('table_id')
        if table_id:
            queryset = queryset.filter(table_id=table_id)
        return queryset


class LookupTableViewSet(viewsets.ModelViewSet):
    queryset = LookupTable.objects.all()
    serializer_class = LookupTableSerializer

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
