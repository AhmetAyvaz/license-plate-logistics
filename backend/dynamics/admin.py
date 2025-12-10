from django.contrib import admin
from .models import DynamicTable, DynamicColumn, DynamicStatus, DynamicRecord, TableMigrationLog, LookupTable, LookupValue


@admin.register(DynamicTable)
class DynamicTableAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'name', 'is_active', 'created_at')
    search_fields = ('name', 'display_name')
    list_filter = ('is_active', 'created_at')


@admin.register(DynamicColumn)
class DynamicColumnAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'name', 'table', 'data_type', 'field_type', 'order', 'is_active')
    search_fields = ('name', 'display_name')
    list_filter = ('table', 'data_type', 'field_type', 'is_active')
    ordering = ('table', 'order')


@admin.register(DynamicStatus)
class DynamicStatusAdmin(admin.ModelAdmin):
    list_display = ('name', 'value', 'table', 'color', 'has_pulse', 'is_active')
    search_fields = ('name', 'value')
    list_filter = ('table', 'is_active', 'has_pulse')


@admin.register(LookupTable)
class LookupTableAdmin(admin.ModelAdmin):
    list_display = ('display_name', 'name', 'table', 'is_active')
    search_fields = ('name', 'display_name')
    list_filter = ('table', 'is_active')


@admin.register(LookupValue)
class LookupValueAdmin(admin.ModelAdmin):
    list_display = ('label', 'value', 'lookup_table', 'code', 'order', 'is_active')
    search_fields = ('label', 'value')
    list_filter = ('lookup_table', 'is_active')
    ordering = ('lookup_table', 'order')


@admin.register(DynamicRecord)
class DynamicRecordAdmin(admin.ModelAdmin):
    list_display = ('table', 'created_at', 'updated_at')
    list_filter = ('table', 'created_at')
    search_fields = ('table__name',)


@admin.register(TableMigrationLog)
class TableMigrationLogAdmin(admin.ModelAdmin):
    list_display = ('table', 'operation', 'performed_by', 'created_at')
    list_filter = ('table', 'operation', 'created_at')
    search_fields = ('performed_by',)
    readonly_fields = ('created_at',)
