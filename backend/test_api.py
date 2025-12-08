import urllib.request
import json

def test_api():
    url = 'http://localhost:8000/api/entries/'
    try:
        with urllib.request.urlopen(url) as response:
            print(f"Status Code: {response.getcode()}")
            if response.getcode() == 200:
                data = json.loads(response.read().decode())
                print(f"Record Count: {len(data)}")
                if len(data) > 0:
                    print("First Record:", data[0])
            else:
                print("Error:", response.read().decode())
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == '__main__':
    test_api()
