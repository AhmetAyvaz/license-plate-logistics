from rest_framework import serializers
from core.models import Role, UserProfile, SystemParameter
from logistics.models import Depot, WhiteList, VehicleEntry, ActionLog, CameraLog
from django.contrib.auth.models import User

class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    role_name = serializers.CharField(source='profile.role.name', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role_name']

class SystemParameterSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemParameter
        fields = '__all__'

class DepotSerializer(serializers.ModelSerializer):
    class Meta:
        model = Depot
        fields = '__all__'

class WhiteListSerializer(serializers.ModelSerializer):
    class Meta:
        model = WhiteList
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
        from logistics.models import TableSettings
        model = TableSettings
        fields = '__all__'
