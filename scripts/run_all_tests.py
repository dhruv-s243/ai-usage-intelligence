import subprocess
import sys
import os

def main():
    print("=" * 60)
    print("AI Usage Intelligence - Running Complete Test Suite")
    print("=" * 60)
    
    env = os.environ.copy()
    env["PYTHONPATH"] = os.path.abspath("backend")
    
    cmd = [sys.executable, "-m", "pytest", "backend/tests", "-v"]
    result = subprocess.run(cmd, env=env)
    
    if result.returncode == 0:
        print("\n[SUCCESS] All backend integration & unit tests passed successfully!")
    else:
        print("\n[FAILURE] One or more tests failed.")
    sys.exit(result.returncode)

if __name__ == "__main__":
    main()
