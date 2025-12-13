#!/usr/bin/env python
"""
Test script to verify DynamicAction functionality
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from dynamics.models import DynamicAction, DynamicTable

# Get or create sample actions for testing
table_4 = DynamicTable.objects.filter(id=4).first()
table_5 = DynamicTable.objects.filter(id=5).first()
table_6 = DynamicTable.objects.filter(id=6).first()

if not table_4:
    print("✗ Table 4 (vehicle_entries) not found")
else:
    print("✓ Table 4 (vehicle_entries) found")
    
    # Create sample action for testing
    action, created = DynamicAction.objects.get_or_create(
        table=table_4,
        name='APPROVE_ENTRY',
        defaults={
            'label': 'Giriş Onayla',
            'action_type': 'STATUS_UPDATE',
            'target_field': 'status',
            'target_value': 'atamasi_yapildi',
            'required_status': 'bekleniyor',
            'is_row_action': True,
            'button_color': 'bg-green-500',
            'button_icon': 'Check',
            'order': 1,
            'is_active': True,
            'requires_confirmation': True,
            'confirmation_message': 'Bu girişi onaylamak istediğinize emin misiniz?'
        }
    )
    if created:
        print(f"  ✓ Created sample action: {action.label}")
    else:
        print(f"  - Action already exists: {action.label}")

if not table_5:
    print("✗ Table 5 (assignment_operations) not found")
else:
    print("✓ Table 5 (assignment_operations) found")

if not table_6:
    print("✗ Table 6 (loading_operations) not found")
else:
    print("✓ Table 6 (loading_operations) found")

# Show all available actions
actions_count = DynamicAction.objects.count()
print(f"\n✓ Total DynamicActions in database: {actions_count}")

if actions_count > 0:
    print("\nAvailable Actions:")
    for action in DynamicAction.objects.all():
        print(f"  - {action.name}: {action.label} ({action.action_type})")
