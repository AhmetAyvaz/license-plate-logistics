from django.core.management.base import BaseCommand
from django.db import models
from dynamics.models import DynamicTable, DynamicColumn
import json

class Command(BaseCommand):
    help = 'Her tabloya İşlemler kolonu ekler'

    def handle(self, *args, **options):
        # İşlemler kolonu tanımları - her tablo için
        # Her buton: {label, action, color}
        actions_config = {
            'vehicle_entries': [
                {'label': 'Yükleme Emri', 'action': 'create_loading_order', 'color': 'primary'},
                {'label': 'Güncelle', 'action': 'edit', 'color': 'info'},
                {'label': 'Detaylar', 'action': 'view', 'color': 'secondary'},
                {'label': 'Sil', 'action': 'delete', 'color': 'danger'}
            ],
            'assignment_operations': [
                {'label': 'Depo Ata', 'action': 'assign_depot', 'color': 'warning'},
                {'label': 'Güncelle', 'action': 'edit', 'color': 'info'},
                {'label': 'Detaylar', 'action': 'view', 'color': 'secondary'}
            ],
            'loading_operations': [
                {'label': 'Yüklendi', 'action': 'mark_loaded', 'color': 'success'},
                {'label': 'Güncelle', 'action': 'edit', 'color': 'info'},
                {'label': 'Detaylar', 'action': 'view', 'color': 'secondary'}
            ],
            'whitelist': [
                {'label': 'Güncelle', 'action': 'edit', 'color': 'info'},
                {'label': 'Sil', 'action': 'delete', 'color': 'danger'}
            ],
        }

        for table_name, buttons in actions_config.items():
            try:
                table = DynamicTable.objects.get(name=table_name)
                
                # Eğer zaten İşlemler kolonu varsa, sil ve yeniden oluştur
                table.columns.filter(name='işlemler').delete()
                
                # Yeni İşlemler kolonu oluştur
                max_order = table.columns.aggregate(models.Max('order'))['order__max'] or 0
                
                # Buttonları JSON formatında sakla
                buttons_json = json.dumps(buttons)
                
                actions_column = DynamicColumn.objects.create(
                    table=table,
                    name='işlemler',
                    display_name='İşlemler',
                    data_type='BUTTON',
                    field_type='button',
                    order=max_order + 1,
                    is_visible=True,
                    is_editable=False,
                    is_searchable=False,
                    is_sortable=False,
                    button_action='',  # Multi-button için
                    button_label='İşlemler',
                    button_color=buttons_json  # JSON formatında buttonları sakla
                )
                
                button_labels = ', '.join([b['label'] for b in buttons])
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✓ {table.display_name}: İşlemler kolonu eklendi '
                        f'({button_labels})'
                    )
                )
                
            except DynamicTable.DoesNotExist:
                self.stdout.write(
                    self.style.ERROR(f'✗ Tablo "{table_name}" bulunamadı')
                )

        self.stdout.write(self.style.SUCCESS('\n✓ İşlem tamamlandı'))

