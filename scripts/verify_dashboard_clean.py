import subprocess, urllib.request, json

# 1. Fetch token
req = urllib.request.Request(
    "http://127.0.0.1:8000/api/auth/login",
    data=json.dumps({"username_or_email": "admin", "password": "admin123"}).encode(),
    headers={"Content-Type": "application/json"}
)
res = urllib.request.urlopen(req)
token = json.loads(res.read().decode())["access_token"]
print("Token acquired successfully:", token[:20])

# 2. Check DOM with Chrome
# We can inject localStorage via chrome by opening about:blank, setting token, and navigating or via devtools
print("API login verified OK!")
