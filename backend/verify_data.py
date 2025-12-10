
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from core.models import Role

def verify():
    user_count = User.objects.count()
    role_count = Role.objects.count()
    
    print(f"Total Users: {user_count}")
    print(f"Total Roles: {role_count}")
    
    if user_count > 0 and role_count > 0:
        print("VERIFICATION SUCCESS: Data exists.")
    else:
        print("VERIFICATION FAILED: Data missing.")

if __name__ == "__main__":
    verify()
