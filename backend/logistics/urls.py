from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import DepotViewSet, VehicleEntryViewSet, ActionLogViewSet, ReportViewSet

router = DefaultRouter()
router.register(r'depots', DepotViewSet)
router.register(r'entries', VehicleEntryViewSet)
router.register(r'logs', ActionLogViewSet)
router.register(r'reports', ReportViewSet, basename='report')

urlpatterns = [
    path('', include(router.urls)),
]
