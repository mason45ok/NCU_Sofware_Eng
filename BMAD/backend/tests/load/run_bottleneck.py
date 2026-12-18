"""在主機執行：python backend/tests/load/run_bottleneck.py <輸出資料夾> [worker 數，預設 3] [人數，逗號分隔，預設 50,200,500,1000]

用來判斷瓶頸在 CPU 還是資料庫。沿用 run_load.py 的環境（judian_load、3 個 sync worker），
只跑 50／200／500／1000 人各一輪，並每 ~6 秒記錄：
  - 虛擬機整體 CPU 與 api 容器內 gunicorn、locust 各佔幾顆核心（讀 /proc，與 Locust 同容器所以要分開看）
  - 資料庫容器 CPU％（docker stats，100% = 一顆核心）與記憶體
  - pg_stat_activity 的連線狀態與等待事件（有沒有在等鎖、等 I/O）
"""

import csv
import importlib.util
import json
import subprocess
import sys
import threading
import time
from pathlib import Path

_spec = importlib.util.spec_from_file_location("run_load", Path(__file__).with_name("run_load.py"))
rl = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rl)

LEVELS = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else "50,200,500,1000").split(",")]
WORKERS = int(sys.argv[2]) if len(sys.argv) > 2 else 3
STAGE_SECONDS, SPAWN = 90, 25

# 在 api 容器內以標準輸入執行，不需要重建映像
PROBE = r"""
import json, os, time
def cpu():
    v = [int(x) for x in open('/proc/stat').readline().split()[1:]]
    return sum(v), v[3] + v[4]
def procs():
    out = {}
    for pid in filter(str.isdigit, os.listdir('/proc')):
        try:
            f = open(f'/proc/{pid}/stat').read().rsplit(')', 1)[1].split()
            cmd = open(f'/proc/{pid}/cmdline').read().replace('\0', ' ')
            out[pid] = (int(f[11]) + int(f[12]), cmd)
        except Exception:
            pass
    return out
t0, i0 = cpu(); p0 = procs(); time.sleep(1); t1, i1 = cpu(); p1 = procs()
tick = max(t1 - t0, 1); cores = os.cpu_count()
def share(key):
    return round(sum(p1[p][0] - p0[p][0] for p in p1 if p in p0 and key in p1[p][1]) / tick * cores, 2)
print(json.dumps({'cores': cores, 'vm_busy': round((1 - (i1 - i0) / tick) * 100),
                  'gunicorn': share('gunicorn'), 'locust': share('locust')}))
"""
STATE_SQL = (
    "SELECT coalesce(string_agg(s || ':' || n, ' '), '') FROM ("
    "SELECT state || '/' || coalesce(wait_event_type, '-') AS s, count(*) AS n "
    "FROM pg_stat_activity WHERE datname='judian_load' AND pid <> pg_backend_pid() "
    "GROUP BY 1 ORDER BY 1) t"
)


class Probe(threading.Thread):
    def __init__(self, path: Path):
        super().__init__(daemon=True)
        self.path, self.stop_flag = path, threading.Event()

    def run(self):
        with self.path.open("w", newline="", encoding="utf-8") as f:
            out = csv.writer(f)
            out.writerow(
                ["time", "label", "cores", "vm_busy_pct", "gunicorn_cores", "locust_cores",
                 "api_mem", "db_cpu_pct", "db_mem", "pg_states"]
            )
            while not self.stop_flag.is_set():
                try:
                    p = subprocess.run(
                        ["docker", "compose", "exec", "-T", "api", "python", "-"],
                        cwd=rl.ROOT, input=PROBE, capture_output=True, text=True, timeout=30,
                    )
                    cpu = json.loads(p.stdout.strip().splitlines()[-1])
                    stats = subprocess.run(
                        ["docker", "stats", "--no-stream", "--format",
                         "{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}", "bmad-api-1", "bmad-db-1"],
                        capture_output=True, text=True, timeout=30,
                    ).stdout.strip().splitlines()
                    s = {x.split("|")[0]: x.split("|") for x in stats}
                    out.writerow([
                        time.strftime("%H:%M:%S"), rl.LABEL[0], cpu["cores"], cpu["vm_busy"],
                        cpu["gunicorn"], cpu["locust"],
                        s["bmad-api-1"][2].split(" / ")[0], s["bmad-db-1"][1].rstrip("%"),
                        s["bmad-db-1"][2].split(" / ")[0], rl.psql(STATE_SQL),
                    ])
                    f.flush()
                except Exception as exc:  # 抽樣失敗不中斷測試
                    out.writerow([time.strftime("%H:%M:%S"), rl.LABEL[0], "ERR", str(exc)[:100]])
                self.stop_flag.wait(3)


def main():
    out = Path(sys.argv[1]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    rl.psql("DROP DATABASE IF EXISTS judian_load WITH (FORCE)", "judian")
    rl.psql("CREATE DATABASE judian_load", "judian")
    rl.psql("CREATE EXTENSION IF NOT EXISTS btree_gist")
    rl.api("mkdir -p /tmp/load && flask db upgrade && flask seed && python -m tests.load.prepare")
    rl.compose(
        "exec", "-d", *rl.ENV, "-w", "/app/backend", "api", "sh", "-c",
        f"gunicorn -w {WORKERS} -b 0.0.0.0:8001 --pid /tmp/load/gunicorn.pid tests.load.wsgi_load:app "
        "> /tmp/load/api.log 2>&1",
    )
    time.sleep(8)
    probe = Probe(out / "bottleneck.csv")
    probe.start()
    try:
        for users in LEVELS:
            rl.locust(out, f"step-{users}", users, SPAWN, STAGE_SECONDS)
            time.sleep(5)
    finally:
        probe.stop_flag.set()
        probe.join()
        (out / "final-overlaps.txt").write_text(rl.psql(rl.OVERLAP) + "\n", encoding="utf-8")
        rl.api("kill $(cat /tmp/load/gunicorn.pid)", check=False)
    print("DONE", flush=True)


if __name__ == "__main__":
    main()
