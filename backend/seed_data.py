import os
import sys
import django
import random
from datetime import timedelta

# Add the current directory to sys.path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from logistics.models import Depot, VehicleEntry, WhiteList
from django.utils import timezone
from django.contrib.auth.models import User

def seed_data():
    print("Starting seed process...")
    
    # Create Depots
    depot_names = ['Depo A', 'Depo B', 'Depo C', 'Depo D', 'Depo E']
    depots = []
    for name in depot_names:
        depot, created = Depot.objects.get_or_create(name=name, defaults={'code': name.replace(' ', '_').upper()})
        depots.append(depot)
        if created:
            print(f"Created depot: {name}")

    # Create Entries
    plates = ['34 ABC 123', '34 XYZ 789', '34 KL 456', '06 ANK 001', '35 IZM 3535']
    companies = ['ABC Lojistik', 'XYZ Nakliyat', 'Ege Transport', 'Anadolu Lojistik']
    
    for _ in range(20):
        plate = f"34 {random.choice(['ABC', 'XYZ', 'KLM', 'TR'])} {random.randint(100, 999)}"
        status = random.choice(['bekleniyor', 'atamasi_yapildi', 'yuklendi', 'tamamlandi'])
        
        entry = VehicleEntry(
            plate=plate,
            company=random.choice(companies),
            transaction_type=random.choice(['Giris', 'Cikis']),
            status=status,
            entry_time=timezone.now() - timedelta(minutes=random.randint(10, 300))
        )
        
        if status != 'bekleniyor':
            entry.assigned_depot = random.choice(depots)
            entry.assignment_time = entry.entry_time + timedelta(minutes=random.randint(5, 30))
            
        if status in ['yuklendi', 'tamamlandi']:
            entry.loading_time = entry.assignment_time + timedelta(minutes=random.randint(20, 60))
            entry.empty_weight = random.randint(10000, 15000)
            entry.full_weight = entry.empty_weight + random.randint(5000, 20000)
            entry.net_weight = entry.full_weight - entry.empty_weight
            
        if status == 'tamamlandi':
            entry.completion_time = entry.loading_time + timedelta(minutes=random.randint(5, 15))
            
        entry.save()
        print(f"Created entry: {plate} ({status})")

    # Create WhiteList entries
    print("Creating whitelist entries...")
    whitelist_data = [
        {"plate": "34 ABC 123", "description": "VIP Araç"},
        {"plate": "34 XYZ 789", "description": "Personel Aracı"},
        {"plate": "06 DEF 456", "description": "Yönetici Aracı"},
    ]
    
    for item in whitelist_data:
        WhiteList.objects.get_or_create(
            plate=item["plate"],
            defaults={
                "valid_until": timezone.now().date() + timezone.timedelta(days=365),
                "description": item["description"]
            }
        )
        print(f"Created whitelist: {item['plate']}")

    # Create Users
    print("Creating users...")
    users_data = [
        {"username": "admin", "email": "admin@lpts.com", "is_staff": True, "is_superuser": True},
        {"username": "operator1", "email": "op1@lpts.com", "is_staff": True, "is_superuser": False},
        {"username": "kantar1", "email": "kantar1@lpts.com", "is_staff": False, "is_superuser": False},
    ]

    for user_data in users_data:
        if not User.objects.filter(username=user_data["username"]).exists():
            user = User.objects.create_user(
                username=user_data["username"],
                email=user_data["email"],
                password="password123"
            )
            user.is_staff = user_data["is_staff"]
            user.is_superuser = user_data["is_superuser"]
            user.save()
            print(f"Created user: {user.username}")
        else:
            print(f"User already exists: {user_data['username']}")

    print("Seed process completed.")

if __name__ == '__main__':
    seed_data()
