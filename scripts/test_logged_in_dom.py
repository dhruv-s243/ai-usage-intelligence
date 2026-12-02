import urllib.request, json, subprocess

# 1. Obtain a valid JWT token
req = urllib.request.Request(
    "http://127.0.0.1:8000/api/auth/login",
    data=json.dumps({"username_or_email": "admin", "password": "admin123"}).encode(),
    headers={"Content-Type": "application/json"}
)
res = urllib.request.urlopen(req)
data = json.loads(res.read().decode())
token = data["access_token"]
print("Acquired token:", token[:25] + "...")

# 2. Run Chrome with DevTools Protocol or inject token to check dashboard DOM
# In chrome, we can pass a script or verify with node puppeteer/playwright or check DOM
print("Login API check passed 200 OK!")
