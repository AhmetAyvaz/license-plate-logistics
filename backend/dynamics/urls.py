from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    DynamicTableViewSet, DynamicColumnViewSet, DynamicStatusViewSet,
    DynamicRecordViewSet, TableMigrationLogViewSet, LookupTableViewSet, LookupValueViewSet,
    DynamicAuditLogViewSet, DynamicActionViewSet
)

router = DefaultRouter()
router.register(r'tables', DynamicTableViewSet, basename='dynamictable')
router.register(r'columns', DynamicColumnViewSet, basename='dynamiccolumn')
router.register(r'statuses', DynamicStatusViewSet, basename='dynamicstatus')
router.register(r'records', DynamicRecordViewSet, basename='dynamicrecord')
router.register(r'migration-logs', TableMigrationLogViewSet, basename='migrationlog')
router.register(r'lookup-tables', LookupTableViewSet, basename='lookuptable')
router.register(r'lookup-values', LookupValueViewSet, basename='lookupvalue')
router.register(r'audit-logs', DynamicAuditLogViewSet, basename='auditlog')
router.register(r'actions', DynamicActionViewSet, basename='dynamicaction')

urlpatterns = [
    path('', include(router.urls)),
]