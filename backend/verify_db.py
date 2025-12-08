import os
import sys
import django

# Add the current directory to sys.path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from logistics.models import VehicleEntry, Depot

def verify_data():
    print(f"Total Depots: {Depot.objects.count()}")
    print(f"Total Entries: {VehicleEntry.objects.count()}")
    
    print("\n--- Recent Entries ---")
    for entry in VehicleEntry.objects.order_by('-entry_time')[:5]:
        print(f"ID: {entry.id} | Plate: {entry.plate} | Status: {entry.status} | Depot: {entry.assigned_depot}")

if __name__ == '__main__':
    verify_data()
