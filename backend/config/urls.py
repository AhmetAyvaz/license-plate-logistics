from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from config.views import (
    SystemParameterViewSet, VehicleEntryViewSet, DepotViewSet, WhiteListViewSet,
    DashboardStatsView, PlateReportView, DailyReportView, UserReportView,
    TableSettingsViewSet, login_view, logout_view, table_config_view,
    available_buttons_view, table_buttons_view, get_current_user
)
from core.views import UserViewSet, RoleViewSet, MessageViewSet

router = DefaultRouter()
router.register(r'parameters', SystemParameterViewSet)
router.register(r'entries', VehicleEntryViewSet)
router.register(r'depots', DepotViewSet)
router.register(r'whitelist', WhiteListViewSet)
router.register(r'users', UserViewSet)
router.register(r'roles', RoleViewSet)
router.register(r'messages', MessageViewSet, basename='message')
router.register(r'dashboard', DashboardStatsView, basename='dashboard')
router.register(r'reports/plate', PlateReportView, basename='report-plate')
router.register(r'reports/daily', DailyReportView, basename='report-daily')
router.register(r'reports/user', UserReportView, basename='report-user')
router.register(r'table-settings', TableSettingsViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include(router.urls)),
    path('api/dynamics/', include('dynamics.urls')),
    path('api/login/', login_view, name='login'),
    path('api/logout/', logout_view, name='logout'),
    path('api/auth/user/', get_current_user, name='get-current-user'),
    path('api/table-config/', table_config_view, name='table-config'),
    path('api/available-buttons/', available_buttons_view, name='available-buttons'),
    path('api/table-buttons/', table_buttons_view, name='table-buttons'),
]
