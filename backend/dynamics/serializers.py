from rest_framework import serializers
from .models import DynamicTable, DynamicColumn, DynamicStatus, DynamicRecord, TableMigrationLog, LookupTable, LookupValue, DynamicAuditLog, DynamicAction


class LookupValueSerializer(serializers.ModelSerializer):
    class Meta:
        model = LookupValue
        fields = ['id', 'value', 'label', 'code', 'color', 'order', 'is_active']


class LookupTableSerializer(serializers.ModelSerializer):
    values = LookupValueSerializer(many=True, read_only=True)

    class Meta:
        model = LookupTable
        fields = ['id', 'name', 'display_name', 'description', 'is_active', 'values']


class DynamicColumnSerializer(serializers.ModelSerializer):
    lookup_table = LookupTableSerializer(read_only=True)

    class Meta:
        model = DynamicColumn
        fields = [
            'id', 'name', 'display_name', 'data_type', 'field_type', 'is_required',
            'is_visible', 'is_editable', 'order', 'is_searchable', 'is_sortable', 'is_active',
            'table', 'lookup_table', 'button_action', 'button_label', 'button_color'
        ]


class DynamicStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = DynamicStatus
        fields = [
            'id', 'name', 'value', 'color', 'text_color', 'has_pulse',
            'description', 'is_active', 'order'
        ]


class DynamicTableSerializer(serializers.ModelSerializer):
    columns = DynamicColumnSerializer(many=True, read_only=True)
    statuses = DynamicStatusSerializer(many=True, read_only=True)
    lookup_tables = LookupTableSerializer(many=True, read_only=True)

    class Meta:
        model = DynamicTable
        fields = [
            'id', 'name', 'display_name', 'description', 'is_active',
            'columns', 'statuses', 'lookup_tables', 'created_at', 'updated_at'
        ]


class DynamicRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = DynamicRecord
        fields = [
            'id', 'table', 'data', 'created_at', 'updated_at',
            'created_by', 'updated_by'
        ]


class TableMigrationLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = TableMigrationLog
        fields = [
            'id', 'table', 'operation', 'affected_column', 'affected_status',
            'old_data', 'new_data', 'performed_by', 'created_at'
        ]


class DynamicAuditLogSerializer(serializers.ModelSerializer):
    """
    SuperAdmin işlemlerinin detaylı audit log'u.
    Kolon silme, güncelleme, visibility değişiklikleri vb. kayıtlanır.
    """
    table_name = serializers.CharField(source='table.name', read_only=True)
    table_display_name = serializers.CharField(source='table.display_name', read_only=True)
    column_name = serializers.CharField(source='column.name', read_only=True)
    column_display_name = serializers.CharField(source='column.display_name', read_only=True)

    class Meta:
        model = DynamicAuditLog
        fields = [
            'id', 'table', 'table_name', 'table_display_name',
            'column', 'column_name', 'column_display_name',
            'action', 'old_value', 'new_value', 'description',
            'performed_by', 'ip_address', 'user_agent', 'created_at'
        ]
        read_only_fields = [
            'id', 'old_value', 'new_value', 'performed_by',
            'ip_address', 'user_agent', 'created_at'
        ]


class DynamicActionSerializer(serializers.ModelSerializer):
    """Dinamik aksiyon butonlarının serileştirilmesi"""
    
    class Meta:
        model = DynamicAction
        fields = [
            'id', 'table', 'name', 'label', 'action_type',
            'target_field', 'target_value', 'required_status',
            'is_row_action', 'button_color', 'button_icon',
            'order', 'is_active', 'dialog_config', 'api_endpoint',
            'requires_confirmation', 'confirmation_message',
            'created_at', 'updated_at', 'created_by', 'updated_by'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by', 'updated_by']
