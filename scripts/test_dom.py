import subprocess

script = """
import subprocess

proc = subprocess.Popen(
    [r'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', '--headless=new', '--disable-gpu', '--virtual-time-budget=5000', '--dump-dom', 'http://localhost:3000'],
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE,
    text=True
)
stdout, stderr = proc.communicate(timeout=10)
idx = stdout.find('id="root"')
if idx != -1:
    print(stdout[idx:idx + 1500])
else:
    print("Not found")
"""

subprocess.run(["python", "-c", script])
