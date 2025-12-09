import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from core.models import Role, UserProfile

def seed_data():
    print("Seeding data...")

    # 1. Create Roles
    roles_data = [
        {
            "name": "Admin",
            "description": "Tam yetkili yönetici",
            "permissions": [
                "view_dashboard", "manage_entry", "manage_assignment", 
                "manage_loading", "view_whitelist", "manage_whitelist", 
                "view_reports", "manage_users", "manage_roles", "manage_settings"
            ]
        },
        {
            "name": "Operatör",
            "description": "Saha operasyon sorumlusu",
            "permissions": [
                "view_dashboard", "manage_entry", "manage_assignment", 
                "manage_loading", "view_whitelist"
            ]
        },
        {
            "name": "İzleyici",
            "description": "Sadece görüntüleme yetkisi",
            "permissions": [
                "view_dashboard", "view_reports", "view_whitelist"
            ]
        }
    ]

    for r_data in roles_data:
        role, created = Role.objects.get_or_create(name=r_data['name'], defaults=r_data)
        if created:
            print(f"Role created: {role.name}")
        else:
            role.permissions = r_data['permissions']
            role.description = r_data['description']
            role.save()
            print(f"Role updated: {role.name}")

    # 2. Create Users
    users_data = [
        {
            "username": "admin_user",
            "password": "password123",
            "first_name": "Admin",
            "last_name": "User",
            "role_name": "Admin",
            "phone": "5551112233"
        },
        {
            "username": "op_user",
            "password": "password123",
            "first_name": "Operasyon",
            "last_name": "Personeli",
            "role_name": "Operatör",
            "phone": "5554445566"
        },
        {
            "username": "view_user",
            "password": "password123",
            "first_name": "İzleme",
            "last_name": "Hesabı",
            "role_name": "İzleyici",
            "phone": "5557778899"
        }
    ]

    for u_data in users_data:
        if not User.objects.filter(username=u_data['username']).exists():
            user = User.objects.create_user(
                username=u_data['username'],
                password=u_data['password'],
                first_name=u_data['first_name'],
                last_name=u_data['last_name'],
                email=f"{u_data['username']}@example.com"
            )
            print(f"User created: {user.username}")
            
            # Create Profile
            role = Role.objects.get(name=u_data['role_name'])
            UserProfile.objects.create(user=user, role=role, phone=u_data['phone'])
            print(f"Profile created for {user.username} with role {role.name}")
        else:
            print(f"User already exists: {u_data['username']}")

    # 3. Create Random Users using fake logic
    import random
    
    first_names = ["Ahmet", "Mehmet", "Ayşe", "Fatma", "Ali", "Veli", "Zeynep", "Elif", "Mustafa", "Can"]
    last_names = ["Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Yıldız", "Öztürk", "Aydın", "Özdemir", "Arslan"]
    
    existing_count = User.objects.count()
    target_count = 25
    
    if existing_count < target_count:
        print(f"Generating {target_count - existing_count} random users...")
        all_roles = list(Role.objects.all())
        
        for i in range(target_count - existing_count):
            fn = random.choice(first_names)
            ln = random.choice(last_names)
            username = f"user_{random.randint(1000, 9999)}"
            while User.objects.filter(username=username).exists():
                username = f"user_{random.randint(1000, 9999)}"
                
            role = random.choice(all_roles)
            
            user = User.objects.create_user(
                username=username,
                password="password123",
                first_name=fn,
                last_name=ln,
                email=f"{username}@test.com"
            )
            
            UserProfile.objects.create(
                user=user,
                role=role,
                phone=f"555{random.randint(1000000, 9999999)}"
            )
            print(f"Random user created: {username} ({role.name})")

    print("Seeding complete.")

if __name__ == '__main__':
    seed_data()
