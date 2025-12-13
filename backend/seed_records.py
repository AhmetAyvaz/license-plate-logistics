#!/usr/bin/env python
"""
Seed script for DynamicRecord - sample data
"""

import os
import sys
import django
from django.db import transaction
from datetime import datetime, timedelta
import random

# Django ayarlarını kur
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
django.setup()

from dynamics.models import DynamicTable, DynamicRecord

@transaction.atomic
def seed_records():
    """Seed örnek veri"""
    print("Örnek veriler ekleniyor...")

    # Sisteme giriş işlemleri örnek verileri
    entry_table = DynamicTable.objects.get(name='vehicle_entries')
    
    sample_entries = [
        {
            'plate': '34ABC1234',
            'company': 'ABC Lojistik',
            'weight_count_target': 3,
            'weight1': 5000,
            'weight2': 5100,
            'tare': 1000,
            'net_weight': 4100,
            'status': 'bekleniyor',
            'entry_time': (datetime.now() - timedelta(hours=2)).isoformat(),
            'entry_user': 'op_user'
        },
        {
            'plate': '35XYZ5678',
            'company': 'XYZ Transport',
            'weight_count_target': 2,
            'weight1': 8000,
            'weight2': 8050,
            'tare': 1500,
            'net_weight': 6550,
            'status': 'atamasi_yapildi',
            'entry_time': (datetime.now() - timedelta(hours=1)).isoformat(),
            'entry_user': 'op_user'
        },
        {
            'plate': '36KLM9012',
            'company': 'KLM Cargo',
            'weight_count_target': 1,
            'weight1': 12000,
            'weight2': 0,
            'tare': 2000,
            'net_weight': 10000,
            'status': 'yuklendi',
            'entry_time': datetime.now().isoformat(),
            'entry_user': 'op_user'
        },
        {
            'plate': '34PQR3456',
            'company': 'PQR Logistics',
            'weight_count_target': 3,
            'weight1': 7000,
            'weight2': 7050,
            'tare': 1200,
            'net_weight': 5850,
            'status': 'tamamlandi',
            'entry_time': (datetime.now() - timedelta(hours=4)).isoformat(),
            'entry_user': 'op_user'
        },
        {
            'plate': '35STU7890',
            'company': 'STU Services',
            'weight_count_target': 2,
            'weight1': 6000,
            'weight2': 6100,
            'tare': 1100,
            'net_weight': 4900,
            'status': 'bekleniyor',
            'entry_time': (datetime.now() - timedelta(minutes=30)).isoformat(),
            'entry_user': 'op_user'
        },
    ]

    for entry_data in sample_entries:
        record, created = DynamicRecord.objects.get_or_create(
            table=entry_table,
            data__plate=entry_data['plate'],
            defaults={
                'data': entry_data,
                'created_by': 'op_user',
            }
        )
        if created:
            print(f"  ✓ {entry_data['plate']} added")
        else:
            print(f"  - {entry_data['plate']} already exists")

    print(f"✅ Sisteme giriş işlemleri: {DynamicRecord.objects.filter(table=entry_table).count()} records")

    # Atama işlemleri örnek verileri
    assignment_table = DynamicTable.objects.get(name='assignment_operations')
    
    sample_assignments = [
        {
            'plate': '34ABC1234',
            'company': 'ABC Lojistik',
            'assigned_depot': 'Depot-1',
            'assigned_worker': 'Worker-A',
            'status': 'atamasi_yapildi',
            'assignment_time': (datetime.now() - timedelta(hours=1, minutes=45)).isoformat(),
            'assigned_by': 'op_user'
        },
        {
            'plate': '35XYZ5678',
            'company': 'XYZ Transport',
            'assigned_depot': 'Depot-2',
            'assigned_worker': 'Worker-B',
            'status': 'atamasi_yapildi',
            'assignment_time': (datetime.now() - timedelta(minutes=50)).isoformat(),
            'assigned_by': 'op_user'
        },
        {
            'plate': '36KLM9012',
            'company': 'KLM Cargo',
            'assigned_depot': 'Depot-1',
            'assigned_worker': 'Worker-A',
            'status': 'atamasi_yapildi',
            'assignment_time': (datetime.now() - timedelta(minutes=5)).isoformat(),
            'assigned_by': 'op_user'
        },
    ]

    for assign_data in sample_assignments:
        record, created = DynamicRecord.objects.get_or_create(
            table=assignment_table,
            data__plate=assign_data['plate'],
            defaults={
                'data': assign_data,
                'created_by': 'op_user',
            }
        )
        if created:
            print(f"  ✓ {assign_data['plate']} assignment added")
        else:
            print(f"  - {assign_data['plate']} assignment already exists")

    print(f"✅ Atama işlemleri: {DynamicRecord.objects.filter(table=assignment_table).count()} records")

    # Yükleme işlemleri örnek verileri
    loading_table = DynamicTable.objects.get(name='loading_operations')
    
    sample_loadings = [
        {
            'plate': '34ABC1234',
            'company': 'ABC Lojistik',
            'weight_count_target': 3,
            'weight1': 5000,
            'weight2': 5100,
            'net_weight': 4100,
            'assigned_depot': 'Depot-1',
            'status': 'yuklendi',
            'entry_time': (datetime.now() - timedelta(hours=2)).isoformat(),
            'assignment_time': (datetime.now() - timedelta(hours=1, minutes=45)).isoformat(),
            'loading_time': (datetime.now() - timedelta(minutes=5)).isoformat(),
        },
        {
            'plate': '34PQR3456',
            'company': 'PQR Logistics',
            'weight_count_target': 3,
            'weight1': 7000,
            'weight2': 7050,
            'net_weight': 5850,
            'assigned_depot': 'Depot-2',
            'status': 'tamamlandi',
            'entry_time': (datetime.now() - timedelta(hours=4)).isoformat(),
            'assignment_time': (datetime.now() - timedelta(hours=3, minutes=30)).isoformat(),
            'loading_time': (datetime.now() - timedelta(hours=2)).isoformat(),
            'completion_time': (datetime.now() - timedelta(hours=1)).isoformat(),
        },
    ]

    for load_data in sample_loadings:
        record, created = DynamicRecord.objects.get_or_create(
            table=loading_table,
            data__plate=load_data['plate'],
            defaults={
                'data': load_data,
                'created_by': 'op_user',
            }
        )
        if created:
            print(f"  ✓ {load_data['plate']} loading added")
        else:
            print(f"  - {load_data['plate']} loading already exists")

    print(f"✅ Yükleme işlemleri: {DynamicRecord.objects.filter(table=loading_table).count()} records")

    print("\n✅ Tüm örnek veriler başarıyla eklendi!")

if __name__ == '__main__':
    try:
        seed_records()
    except Exception as e:
        print(f"❌ Hata: {e}")
        import traceback
        traceback.print_exc()
