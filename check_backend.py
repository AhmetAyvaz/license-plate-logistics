import urllib.request
import urllib.error
import json

BASE_URL = "http://localhost:8000/api/parameters/"

def get_page_configs():
    try:
        with urllib.request.urlopen(BASE_URL + "page_configs/") as response:
            data = json.loads(response.read().decode())
            print("GET Success:", data)
            return data
    except urllib.error.HTTPError as e:
        print(f"GET Failed: {e.code} - {e.reason}")
        return None
    except Exception as e:
        print(f"GET Error: {e}")
        return None

def create_page_configs():
    data = {
        "key": "page_configs",
        "value": [{"id": "script-test", "title": "Script Test Page", "components": []}],
        "description": "Created by script"
    }
    req = urllib.request.Request(BASE_URL, data=json.dumps(data).encode(), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as response:
            print("POST Success:", response.read().decode())
    except urllib.error.HTTPError as e:
        print(f"POST Failed: {e.code} - {e.reason}")
        print(e.read().decode())

def update_page_configs():
    data = {
        "key": "page_configs",
        "value": [{"id": "script-test", "title": "Script Test Page Updated", "components": []}],
        "description": "Updated by script"
    }
    req = urllib.request.Request(BASE_URL + "page_configs/", data=json.dumps(data).encode(), headers={'Content-Type': 'application/json'}, method='PUT')
    try:
        with urllib.request.urlopen(req) as response:
            print("PUT Success:", response.read().decode())
    except urllib.error.HTTPError as e:
        print(f"PUT Failed: {e.code} - {e.reason}")
        print(e.read().decode())

print("--- Checking existing configs ---")
existing = get_page_configs()

if existing:
    print("--- Updating existing configs ---")
    update_page_configs()
else:
    print("--- Creating new configs ---")
    create_page_configs()

print("--- Verifying changes ---")
get_page_configs()
