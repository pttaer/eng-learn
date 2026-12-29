"""Runs the last four models once the Kokoro recording has been gone for 3 minutes; steps aside if it starts again."""
import subprocess, sys, time
from pathlib import Path
HERE = Path(__file__).parent
MODELS = ['nanbeige4.3-3b', 'spark-x2.6-4b', 'k2-horizon-3.7b', 'gemma4-e2b-viet-cot']
ASK = ("$ErrorActionPreference='Stop'; @(Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | "
       "Where-Object { $_.CommandLine -match 'prerender-kokoro' }).Count")

def recording():
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-Command', ASK], capture_output=True, text=True, timeout=60)
        return int(r.stdout.strip()) > 0
    except (ValueError, subprocess.SubprocessError):
        return True                              # unknown counts as busy

def say(text): print(time.strftime('%H:%M'), text, flush=True)

if __name__ == '__main__':
    if '--check' in sys.argv:
        sys.exit(print('recording now:', recording()))
    say('waiting for the recording to end')
    while True:
        quiet = 0
        while quiet < 4:                         # four looks, a minute apart
            quiet = 0 if recording() else quiet + 1
            if quiet < 4:
                time.sleep(60)
        say('recording is gone, starting the models')
        run = subprocess.Popen([sys.executable, '-I', '-u', str(HERE / 'bench.py'), '--only', *MODELS], cwd=HERE)
        while run.poll() is None:
            time.sleep(20)
            if recording():
                run.kill(); run.wait()           # its server closes with it; answers are saved one by one
                say('recording started again, waiting'); break
        else:
            sys.exit(run.returncode)
