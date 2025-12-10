from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Role, UserProfile

class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = '__all__'

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = ['phone', 'role']

class UserSerializer(serializers.ModelSerializer):
    # Flatten profile fields into the main user object for the API
    phone = serializers.CharField(source='profile.phone', required=False, allow_blank=True)
    role = serializers.PrimaryKeyRelatedField(source='profile.role', queryset=Role.objects.all(), required=False, allow_null=True)
    role_name = serializers.CharField(source='profile.role.name', read_only=True)
    
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'phone', 'role', 'role_name', 'password', 'is_active']

    def create(self, validated_data):
        profile_data = validated_data.pop('profile', {})
        password = validated_data.pop('password', None)
        
        user = User.objects.create(**validated_data)
        if password:
            user.set_password(password)
            user.save()
            
        # Profile is created by signal typically, but we update or ensure it exists
        # In case signals aren't set up, we get_or_create
        profile, created = UserProfile.objects.get_or_create(user=user)
        
        if 'phone' in profile_data:
            profile.phone = profile_data['phone']
        if 'role' in profile_data:
            profile.role = profile_data['role']
        profile.save()
        
        return user

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', {})
        password = validated_data.pop('password', None)
        
        # Update User fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
            
        if password:
            instance.set_password(password)
            
        instance.save()

        # Update Profile fields
        profile = instance.profile
        if 'phone' in profile_data:
            profile.phone = profile_data['phone']
        if 'role' in profile_data:
            profile.role = profile_data['role']
        profile.save()

        return instance
