#!/usr/bin/env python
"""
Seed script for DynamicTable system
Bu script tablolar, kolonlar, statüler ve lookup değerlerini ekler
"""

import os
import sys
import django
from django.db import transaction

# Django ayarlarını kur
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
sys.path.insert(0, '/home/ahmetayvaz/Downloads/license-plate-logistics-main /license-plate-logistics-main/backend')
django.setup()

from dynamics.models import DynamicTable, DynamicColumn, DynamicStatus, LookupTable, LookupValue

@transaction.atomic
def seed_data():
    """Seed test data"""
    print("Verileri ekleniyor...")

    # Sisteme giriş işlemleri tablosu
    entry_table, created = DynamicTable.objects.get_or_create(
        name='vehicle_entries',
        defaults={
            'display_name': 'Sisteme giriş işlemleri',
            'description': 'Araç giriş işlemleri'
        }
    )
    print(f"Sisteme giriş işlemleri Tablosu: {'Oluşturuldu' if created else 'Mevcut'}")

    # Statü dropdown
    entry_status_lookup, created = LookupTable.objects.get_or_create(
        name='entry_status',
        table=entry_table,
        defaults={
            'display_name': 'Giriş Statüsü',
            'description': 'Giriş işleminin durumu'
        }
    )

    entry_statuses = [
        {'value': 'bekleniyor', 'label': 'Bekleniyor', 'code': 'B', 'color': '#FFC107'},
        {'value': 'atamasi_yapildi', 'label': 'Ataması Yapıldı', 'code': 'A', 'color': '#2196F3'},
        {'value': 'yuklendi', 'label': 'Yüklendi', 'code': 'Y', 'color': '#4CAF50'},
        {'value': 'tamamlandi', 'label': 'Tamamlandı', 'code': 'T', 'color': '#9C27B0'},
    ]
    
    for status_data in entry_statuses:
        LookupValue.objects.get_or_create(
            lookup_table=entry_status_lookup,
            value=status_data['value'],
            defaults={
                'label': status_data['label'],
                'code': status_data['code'],
                'color': status_data['color']
            }
        )
    print(f"Statü Değerleri eklendi: {len(entry_statuses)}")

    # İşlem Tipi lookup
    transaction_type_lookup, created = LookupTable.objects.get_or_create(
        name='transaction_type',
        table=entry_table,
        defaults={
            'display_name': 'İşlem Tipi',
            'description': 'Giriş veya Çıkış'
        }
    )

    transaction_types = [
        {'value': 'Giris', 'label': 'Hammadde Bırakma', 'code': 'G'},
        {'value': 'Cikis', 'label': 'Malzeme Çıkışı', 'code': 'C'},
    ]

    for tt_data in transaction_types:
        LookupValue.objects.get_or_create(
            lookup_table=transaction_type_lookup,
            value=tt_data['value'],
            defaults={
                'label': tt_data['label'],
                'code': tt_data['code']
            }
        )

    # Sisteme giriş kolonları
    entry_columns = [
        {'name': 'plate', 'display_name': 'Plaka', 'data_type': 'TEXT', 'field_type': 'text', 'is_required': True, 'is_editable': True, 'is_searchable': True, 'order': 1},
        {'name': 'company', 'display_name': 'Firma', 'data_type': 'TEXT', 'field_type': 'text', 'is_required': True, 'is_editable': True, 'order': 2},
        {'name': 'weight_count_target', 'display_name': 'Tartım', 'data_type': 'INTEGER', 'field_type': 'number', 'is_required': False, 'is_editable': True, 'order': 3},
        {'name': 'weight1', 'display_name': 'Ağırlık 1', 'data_type': 'FLOAT', 'field_type': 'number', 'is_required': False, 'is_editable': True, 'order': 4},
        {'name': 'weight2', 'display_name': 'Ağırlık 2', 'data_type': 'FLOAT', 'field_type': 'number', 'is_required': False, 'is_editable': True, 'order': 5},
        {'name': 'net_weight', 'display_name': 'Net Ağırlık', 'data_type': 'FLOAT', 'field_type': 'number', 'is_required': False, 'is_editable': False, 'order': 6},
        {'name': 'transaction_type', 'display_name': 'İşlem Tipi', 'data_type': 'DROPDOWN', 'field_type': 'dropdown', 'is_editable': True, 'lookup_table': transaction_type_lookup, 'order': 7},
        {'name': 'status', 'display_name': 'Durum', 'data_type': 'DROPDOWN', 'field_type': 'dropdown', 'is_editable': False, 'lookup_table': entry_status_lookup, 'order': 8},
        {'name': 'assigned_depot', 'display_name': 'Depo', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 9},
        {'name': 'entry_time', 'display_name': 'Kayıt Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'is_sortable': True, 'order': 10},
        {'name': 'assignment_time', 'display_name': 'Atama Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 11},
        {'name': 'loading_time', 'display_name': 'Yükleme Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 12},
        {'name': 'completion_time', 'display_name': 'Tamamlanma Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 13},
        {'name': 'load_order_pdf', 'display_name': 'Yükleme Emri', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': True, 'order': 14},
    ]

    for col_data in entry_columns:
        DynamicColumn.objects.get_or_create(
            table=entry_table,
            name=col_data['name'],
            defaults={
                'display_name': col_data['display_name'],
                'data_type': col_data['data_type'],
                'field_type': col_data['field_type'],
                'is_required': col_data.get('is_required', False),
                'is_editable': col_data.get('is_editable', True),
                'is_searchable': col_data.get('is_searchable', False),
                'is_sortable': col_data.get('is_sortable', False),
                'lookup_table': col_data.get('lookup_table'),
                'order': col_data['order']
            }
        )
    print(f"Sisteme giriş kolonları eklendi: {len(entry_columns)}")

    # Atama işlemleri tablosu
    assignment_table, created = DynamicTable.objects.get_or_create(
        name='assignment_operations',
        defaults={
            'display_name': 'Atama işlemleri',
            'description': 'Plakalara depo atama işlemleri'
        }
    )
    print(f"Atama işlemleri Tablosu: {'Oluşturuldu' if created else 'Mevcut'}")

    # Depo dropdown
    depot_lookup, created = LookupTable.objects.get_or_create(
        name='depots',
        table=assignment_table,
        defaults={
            'display_name': 'Depolar',
            'description': 'Depo listesi'
        }
    )

    depot_values = [
        {'value': 'depot_1', 'label': 'Depo 1', 'code': 'D1', 'color': '#FF5722'},
        {'value': 'depot_2', 'label': 'Depo 2', 'code': 'D2', 'color': '#2196F3'},
        {'value': 'depot_3', 'label': 'Depo 3', 'code': 'D3', 'color': '#9C27B0'},
    ]

    for depot_data in depot_values:
        LookupValue.objects.get_or_create(
            lookup_table=depot_lookup,
            value=depot_data['value'],
            defaults={
                'label': depot_data['label'],
                'code': depot_data['code'],
                'color': depot_data['color']
            }
        )
    print(f"Depo Değerleri eklendi: {len(depot_values)}")

    # Atama işlemleri kolonları
    assignment_columns = [
        {'name': 'plate', 'display_name': 'Plaka', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 1},
        {'name': 'company', 'display_name': 'Firma', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 2},
        {'name': 'weight_count_target', 'display_name': 'Tartım', 'data_type': 'INTEGER', 'field_type': 'number', 'is_editable': False, 'order': 3},
        {'name': 'weight1', 'display_name': 'Ağırlık 1', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 4},
        {'name': 'weight2', 'display_name': 'Ağırlık 2', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 5},
        {'name': 'net_weight', 'display_name': 'Net Ağırlık', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 6},
        {'name': 'status', 'display_name': 'Durum', 'data_type': 'DROPDOWN', 'field_type': 'dropdown', 'is_editable': False, 'lookup_table': entry_status_lookup, 'order': 7},
        {'name': 'assigned_depot', 'display_name': 'Depo', 'data_type': 'DROPDOWN', 'field_type': 'dropdown', 'is_editable': True, 'lookup_table': depot_lookup, 'order': 8},
        {'name': 'entry_time', 'display_name': 'Kayıt Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 9},
        {'name': 'assignment_time', 'display_name': 'Atama Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 10},
    ]

    for col_data in assignment_columns:
        DynamicColumn.objects.get_or_create(
            table=assignment_table,
            name=col_data['name'],
            defaults={
                'display_name': col_data['display_name'],
                'data_type': col_data['data_type'],
                'field_type': col_data['field_type'],
                'is_editable': col_data.get('is_editable', True),
                'lookup_table': col_data.get('lookup_table'),
                'order': col_data['order']
            }
        )
    print(f"Atama işlemleri Kolonları eklendi: {len(assignment_columns)}")

    # Yükleme işlemleri tablosu
    loading_table, created = DynamicTable.objects.get_or_create(
        name='loading_operations',
        defaults={
            'display_name': 'Yükleme işlemleri',
            'description': 'Plaka yükleme işlemleri'
        }
    )
    print(f"Yükleme işlemleri Tablosu: {'Oluşturuldu' if created else 'Mevcut'}")

    # Yükleme işlemleri kolonları
    loading_columns = [
        {'name': 'plate', 'display_name': 'Plaka', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 1},
        {'name': 'company', 'display_name': 'Firma', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 2},
        {'name': 'weight_count_target', 'display_name': 'Tartım', 'data_type': 'INTEGER', 'field_type': 'number', 'is_editable': False, 'order': 3},
        {'name': 'weight1', 'display_name': 'Ağırlık 1', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 4},
        {'name': 'weight2', 'display_name': 'Ağırlık 2', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 5},
        {'name': 'net_weight', 'display_name': 'Net Ağırlık', 'data_type': 'FLOAT', 'field_type': 'number', 'is_editable': False, 'order': 6},
        {'name': 'assigned_depot', 'display_name': 'Depo', 'data_type': 'TEXT', 'field_type': 'text', 'is_editable': False, 'order': 7},
        {'name': 'status', 'display_name': 'Durum', 'data_type': 'DROPDOWN', 'field_type': 'dropdown', 'is_editable': False, 'lookup_table': entry_status_lookup, 'order': 8},
        {'name': 'entry_time', 'display_name': 'Kayıt Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 9},
        {'name': 'assignment_time', 'display_name': 'Atama Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 10},
        {'name': 'loading_time', 'display_name': 'Yükleme Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 11},
        {'name': 'completion_time', 'display_name': 'Tamamlanma Zamanı', 'data_type': 'DATETIME', 'field_type': 'date', 'is_editable': False, 'order': 12},
    ]

    for col_data in loading_columns:
        DynamicColumn.objects.get_or_create(
            table=loading_table,
            name=col_data['name'],
            defaults={
                'display_name': col_data['display_name'],
                'data_type': col_data['data_type'],
                'field_type': col_data['field_type'],
                'is_editable': col_data.get('is_editable', True),
                'lookup_table': col_data.get('lookup_table'),
                'order': col_data['order']
            }
        )
    print(f"Yükleme işlemleri Kolonları eklendi: {len(loading_columns)}")

    print("✅ Tüm veriler başarıyla eklendi!")

if __name__ == '__main__':
    try:
        seed_data()
    except Exception as e:
        print(f"❌ Hata: {e}")
        import traceback
        traceback.print_exc()

