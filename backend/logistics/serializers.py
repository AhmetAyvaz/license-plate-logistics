from rest_framework import serializers
from .models import Depot, VehicleEntry, ActionLog, TableSettings

class DepotSerializer(serializers.ModelSerializer):
    class Meta:
        model = Depot
        fields = '__all__'

class VehicleEntrySerializer(serializers.ModelSerializer):
    depot_name = serializers.CharField(source='assigned_depot.name', read_only=True)

    class Meta:
        model = VehicleEntry
        fields = '__all__'

class ActionLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActionLog
        fields = '__all__'

class TableSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = TableSettings
        fields = '__all__'
