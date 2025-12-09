import urllib.request
import json

try:
    with urllib.request.urlopen('http://localhost:8000/api/parameters/page_configs/') as response:
        if response.status == 200:
            data = json.loads(response.read().decode())
            print("Page Configs:", json.dumps(data, indent=2))
        else:
            print(f"Error: {response.status}")
except Exception as e:
    print(f"Connection error: {e}")
