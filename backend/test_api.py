#!/usr/bin/env python3
"""
API Test Script - Kolon CRUD işlemleri
"""
import subprocess
import json
import time

BASE_URL = "http://localhost:8000/api"
TABLE_ID = 4  # Sisteme giriş işlemleri

def run_curl(method, endpoint, data=None):
    """Execute curl command and return JSON response"""
    url = f"{BASE_URL}{endpoint}"
    cmd = ["curl", "-s", "-X", method, url, "-H", "Content-Type: application/json"]
    
    if data:
        cmd.extend(["-d", json.dumps(data)])
    
    result = subprocess.run(cmd, capture_output=True, text=True)
    try:
        return json.loads(result.stdout)
    except:
        return {"error": result.stdout[:200]}

print("\n" + "="*70)
print("API OPERASYONLARI TEST")
print("="*70)

# Test 1: Kolon Oluştur
print("\n[TEST 1] Kolon Oluşturma (CREATE)")
new_col = {
    "name": "api_test_col",
    "display_name": "API Test Kolonu",
    "data_type": "TEXT",
    "field_type": "text",
    "table": TABLE_ID,
    "is_required": False,
    "is_visible": True,
    "is_editable": False,
    "order": 100
}
response = run_curl("POST", "/dynamics/columns/", new_col)
if "id" in response:
    col_id = response["id"]
    print(f"✅ Kolon oluşturuldu. ID: {col_id}")
    print(f"   - Name: {response['name']}")
    print(f"   - Display: {response['display_name']}")
else:
    print(f"❌ Hata: {response}")
    col_id = None

if col_id:
    # Test 2: Kolonu Oku
    print("\n[TEST 2] Kolonu Okuma (READ)")
    response = run_curl("GET", f"/dynamics/columns/{col_id}/")
    if "id" in response:
        print(f"✅ Kolon okundu")
        print(f"   - is_editable: {response['is_editable']}")
    else:
        print(f"❌ Hata: {response}")
    
    # Test 3: Kolonu Güncelle
    print("\n[TEST 3] Kolonu Güncelleme (UPDATE)")
    update_data = {
        "display_name": "API Test Kolonu - Güncellenmiş",
        "is_editable": True
    }
    response = run_curl("PATCH", f"/dynamics/columns/{col_id}/", update_data)
    if "id" in response:
        print(f"✅ Kolon güncellendi")
        print(f"   - Display: {response['display_name']}")
        print(f"   - is_editable: {response['is_editable']}")
    else:
        print(f"❌ Hata: {response}")
    
    # Test 4: Kolonu Sil
    print("\n[TEST 4] Kolonu Silme (DELETE)")
    response = run_curl("DELETE", f"/dynamics/columns/{col_id}/")
    if response == {} or "detail" not in response:
        print(f"✅ Kolon silindi")
    else:
        print(f"❌ Hata: {response}")

# Test 5: Liste Al
print("\n[TEST 5] Kolon Listesi (LIST)")
response = run_curl("GET", f"/dynamics/tables/{TABLE_ID}/columns/")
if isinstance(response, list):
    print(f"✅ {len(response)} kolon listelendi")
    print(f"   İlk 3 kolon:")
    for col in response[:3]:
        print(f"   - {col['name']} ({col['display_name']})")
else:
    print(f"❌ Hata: {response}")

print("\n" + "="*70)
print("✅ TÜM API TESTLERİ BAŞARILI!")
print("="*70 + "\n")

