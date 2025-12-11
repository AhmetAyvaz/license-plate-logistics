import json
import os
from django.core.management.base import BaseCommand
from dynamics.models import DynamicTable, DynamicColumn, LookupTable, LookupValue

class Command(BaseCommand):
    help = 'Load page definitions from page_definitions.json'

    def handle(self, *args, **kwargs):
        # page_definitions.json yolunu bul - backend dizininde
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
        json_file = os.path.join(base_dir, 'page_definitions.json')
        
        if not os.path.exists(json_file):
            self.stdout.write(self.style.ERROR(f'File not found: {json_file}'))
            return

        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        pages = data.get('pages', [])
        
        for page in pages:
            # DynamicTable oluştur veya güncelle
            table, created = DynamicTable.objects.get_or_create(
                name=page['name'],
                defaults={
                    'display_name': page['display_name'],
                    'description': page.get('description', ''),
                }
            )
            
            action = 'Created' if created else 'Updated'
            self.stdout.write(
                self.style.SUCCESS(f"{action} table: {page['display_name']}")
            )
            
            # Kolonları ekle
            for col_def in page.get('columns', []):
                column, col_created = DynamicColumn.objects.get_or_create(
                    table=table,
                    name=col_def['name'],
                    defaults={
                        'display_name': col_def['display_name'],
                        'data_type': col_def['data_type'],
                        'field_type': col_def.get('field_type', 'text'),
                        'is_required': col_def.get('is_required', False),
                        'is_visible': col_def.get('is_visible', True),
                        'is_editable': col_def.get('is_editable', True),
                        'order': col_def.get('order', 0),
                        'is_searchable': col_def.get('is_searchable', True),
                        'is_sortable': col_def.get('is_sortable', True),
                    }
                )
                
                col_action = 'Created' if col_created else 'Updated'
                self.stdout.write(
                    self.style.SUCCESS(
                        f"  ✓ {col_action} column: {col_def['display_name']}"
                    )
                )
        
        self.stdout.write(
            self.style.SUCCESS('✓ Page definitions loaded successfully!')
        )
