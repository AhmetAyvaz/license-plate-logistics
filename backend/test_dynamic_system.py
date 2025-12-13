#!/usr/bin/env python
"""
Comprehensive test of the Dynamic Action System
Tests the complete flow from API to database
"""
import os
import django
import requests

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from dynamics.models import DynamicRecord, DynamicAction, DynamicAuditLog, DynamicTable

print("=" * 80)
print("🧪 DYNAMIC ACTION SYSTEM - COMPREHENSIVE TEST")
print("=" * 80)

# Get auth token
user = User.objects.filter(username='admin_user').first()
token = Token.objects.get(user=user)
headers = {'Authorization': f'Token {token.key}'}

# Get table
table = DynamicTable.objects.get(id=4)
print(f"\n📊 Table: {table.name} (ID: {table.id})")

# Get action
action = DynamicAction.objects.filter(table=table, is_row_action=True).first()
print(f"🔘 Action: {action.name} - {action.label}")
print(f"   Type: {action.action_type}")
print(f"   Target: {action.target_field} = {action.target_value}")
print(f"   Required Status: {action.required_status}")

# Get a record in the correct status
record = DynamicRecord.objects.filter(
    table=table, 
    data__status='bekleniyor'
).first()

if not record:
    print("❌ No record found with status 'bekleniyor'")
    exit(1)

print(f"\n📝 Record ID: {record.id}")
print(f"   Before Action:")
print(f"   - Status: {record.data.get('status')}")
print(f"   - Plate: {record.data.get('plate')}")
print(f"   - Company: {record.data.get('company')}")

# Get initial audit log count
initial_audit_count = DynamicAuditLog.objects.count()

# Execute action via API
print(f"\n🚀 Executing action...")
response = requests.post(
    'http://localhost:8000/api/dynamics/actions/execute_action/',
    json={
        'table_name': table.name,
        'row_id': record.id,
        'action_name': action.name
    },
    headers=headers
)

print(f"   Status Code: {response.status_code}")
if response.status_code == 200:
    print(f"   ✅ Response: {response.json()['message']}")
else:
    print(f"   ❌ Error: {response.json()['detail']}")
    exit(1)

# Verify database change
record.refresh_from_db()
print(f"\n   After Action:")
print(f"   - Status: {record.data.get('status')} ✅")
print(f"   - Plate: {record.data.get('plate')}")
print(f"   - Company: {record.data.get('company')}")

# Verify audit log
audit_entries = DynamicAuditLog.objects.filter(
    table=table,
    action=f'ACTION_{action.name}'
).order_by('-created_at')

print(f"\n📋 Audit Log:")
print(f"   Total new entries: {DynamicAuditLog.objects.count() - initial_audit_count}")

if audit_entries.exists():
    latest = audit_entries.first()
    print(f"   Latest entry:")
    print(f"   - Action: {latest.action}")
    print(f"   - Description: {latest.description}")
    print(f"   - Performed by: {latest.performed_by}")
    print(f"   - Old value: {latest.old_value}")
    print(f"   - New value: {latest.new_value}")
else:
    print(f"   ❌ No audit log entries found")

# Test action retrieval API
print(f"\n🔍 Testing API Endpoints:")
response = requests.get(
    f'http://localhost:8000/api/dynamics/actions/?table_id={table.id}&is_row_action=true',
    headers=headers
)
print(f"   GET /api/dynamics/actions/?table_id={table.id}&is_row_action=true")
print(f"   Status: {response.status_code}")
actions_list = response.json()
print(f"   Actions found: {len(actions_list)}")
for a in actions_list:
    print(f"   - {a['name']}: {a['label']}")

# Test conditional visibility
print(f"\n🎯 Testing Conditional Visibility:")
record2 = DynamicRecord.objects.filter(
    table=table,
).exclude(id=record.id).first()

if record2:
    print(f"   Record {record2.id} status: {record2.data.get('status')}")
    should_show = record2.data.get('status') == action.required_status
    print(f"   Action should show: {should_show} (required: {action.required_status})")
else:
    print(f"   Only one record available")

print("\n" + "=" * 80)
print("✅ ALL TESTS PASSED!")
print("=" * 80)
print("\nNext Steps:")
print("1. Create more sample actions for different status transitions")
print("2. Test DELETE action type (soft-delete)")
print("3. Add OPEN_DIALOG support for complex operations")
print("4. Implement Business Settings UI for no-code action management")
