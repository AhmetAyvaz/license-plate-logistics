# Sistem genelinde kullanılabilecek sabit butonlar
# Her buton: {id (unique), label, action, color, icon}

AVAILABLE_BUTTONS = {
    'delete': {
        'id': 'delete',
        'label': 'Sil',
        'action': 'delete',
        'color': 'danger',
        'icon': 'trash'
    },
    'edit': {
        'id': 'edit',
        'label': 'Güncelle',
        'action': 'edit',
        'color': 'info',
        'icon': 'edit'
    },
    'view': {
        'id': 'view',
        'label': 'Detaylar',
        'action': 'view',
        'color': 'secondary',
        'icon': 'info'
    },
    'create_loading_order': {
        'id': 'create_loading_order',
        'label': 'Yükleme Emri',
        'action': 'create_loading_order',
        'color': 'primary',
        'icon': 'package'
    },
    'assign_depot': {
        'id': 'assign_depot',
        'label': 'Depo Ata',
        'action': 'assign_depot',
        'color': 'warning',
        'icon': 'map-pin'
    },
    'mark_loaded': {
        'id': 'mark_loaded',
        'label': 'Yüklendi',
        'action': 'mark_loaded',
        'color': 'success',
        'icon': 'check-circle'
    },
    'export_pdf': {
        'id': 'export_pdf',
        'label': 'PDF İndir',
        'action': 'export_pdf',
        'color': 'danger',
        'icon': 'download'
    },
    'export_excel': {
        'id': 'export_excel',
        'label': 'Excel İndir',
        'action': 'export_excel',
        'color': 'success',
        'icon': 'download'
    },
    'duplicate': {
        'id': 'duplicate',
        'label': 'Çoğalt',
        'action': 'duplicate',
        'color': 'info',
        'icon': 'copy'
    },
    'archive': {
        'id': 'archive',
        'label': 'Arşivle',
        'action': 'archive',
        'color': 'secondary',
        'icon': 'archive'
    },
    'restore': {
        'id': 'restore',
        'label': 'Geri Getir',
        'action': 'restore',
        'color': 'info',
        'icon': 'undo'
    },
    'approve': {
        'id': 'approve',
        'label': 'Onayla',
        'action': 'approve',
        'color': 'success',
        'icon': 'check'
    },
    'reject': {
        'id': 'reject',
        'label': 'Reddet',
        'action': 'reject',
        'color': 'danger',
        'icon': 'x'
    },
}

# Her tablo için önerilen varsayılan butonlar
DEFAULT_TABLE_BUTTONS = {
    'vehicle_entries': ['create_loading_order', 'edit', 'view', 'delete'],
    'assignment_operations': ['assign_depot', 'edit', 'view'],
    'loading_operations': ['mark_loaded', 'edit', 'view'],
    'whitelist': ['edit', 'delete'],
    'user_management': ['edit', 'view', 'delete'],
    'role_management': ['edit', 'view', 'delete'],
    'reports_user': ['view', 'export_pdf', 'export_excel'],
    'reports_entry': ['view', 'export_pdf', 'export_excel'],
    'reports_vehicle': ['view', 'export_pdf', 'export_excel'],
}
