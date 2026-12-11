"""Background launcher for Docker Desktop and the local observability stack."""

from __future__ import annotations

import logging
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Any, Dict

logger = logging.getLogger(__name__)

_REPO_ROOT = Path(__file__).resolve().parents[2]
_COMPOSE_FILE = _REPO_ROOT / "docker-compose.observability.yml"
_OBSERVABILITY_PORTS = {
    "grafana": 3001,
    "prometheus": 9090,
    "jaeger": 16686,
}

_state_lock = threading.Lock()
_starting = False
_last_error: str | None = None
_last_stage: str = "idle"


def _is_port_open(port: int, timeout: float = 0.25) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=timeout):
            return True
    except OSError:
        return False


def _find_docker_desktop_exe() -> str | None:
    if sys.platform != "win32":
        return None
    candidates = [
        Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Docker" / "Docker" / "Docker Desktop.exe",
        Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Docker" / "Docker" / "Docker Desktop.exe",
        Path(os.environ.get("LocalAppData", "")) / "Docker" / "Docker Desktop.exe",
    ]
    for candidate in candidates:
        if str(candidate) and candidate.is_file():
            return str(candidate)
    return shutil.which("Docker Desktop.exe")


def _docker_ready(timeout: float = 4.0) -> bool:
    if not shutil.which("docker"):
        return False
    try:
        res = subprocess.run(
            ["docker", "info", "--format", "{{.ServerVersion}}"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=timeout,
            check=False,
        )
        return res.returncode == 0
    except Exception:
        return False


def get_observability_status() -> Dict[str, Any]:
    """Return live reachability of Grafana, Prometheus, and Jaeger plus startup state."""
    services = {name: _is_port_open(port) for name, port in _OBSERVABILITY_PORTS.items()}
    all_up = all(services.values())
    with _state_lock:
        starting = _starting and not all_up
        stage = "running" if all_up else (_last_stage if starting else ("error" if _last_error else "stopped"))
        last_error = None if all_up else _last_error
    return {
        "status": "running" if all_up else ("starting" if starting else "stopped"),
        "stage": stage,
        "services": services,
        "error": last_error,
    }


def _startup_worker() -> None:
    global _starting, _last_error, _last_stage
    try:
        with _state_lock:
            _last_error = None
            _last_stage = "checking_docker"

        if not _docker_ready():
            exe = _find_docker_desktop_exe()
            if not exe:
                with _state_lock:
                    _last_error = "Docker Desktop is not running and Docker Desktop.exe was not found."
                    _last_stage = "error"
                return

            with _state_lock:
                _last_stage = "starting_docker_desktop"
            logger.info("Starting Docker Desktop from %s", exe)
            creationflags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
            subprocess.Popen(
                [exe],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                stdin=subprocess.DEVNULL,
                creationflags=creationflags,
            )

            deadline = time.monotonic() + 90.0
            while time.monotonic() < deadline:
                if _docker_ready(timeout=4.0):
                    break
                time.sleep(3.0)
            else:
                with _state_lock:
                    _last_error = "Docker Desktop did not become ready within 90 seconds."
                    _last_stage = "error"
                return

        with _state_lock:
            _last_stage = "starting_containers"
        res = subprocess.run(
            ["docker", "compose", "-f", str(_COMPOSE_FILE), "up", "-d"],
            cwd=str(_REPO_ROOT),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            timeout=120,
            check=False,
        )
        if res.returncode != 0:
            with _state_lock:
                _last_error = (res.stdout or "docker compose up failed").strip()[-300:]
                _last_stage = "error"
            return

        with _state_lock:
            _last_stage = "running"
    except Exception as exc:
        logger.warning("Observability auto-start failed: %s", exc)
        with _state_lock:
            _last_error = str(exc)
            _last_stage = "error"
    finally:
        with _state_lock:
            _starting = False


def ensure_observability_started() -> Dict[str, Any]:
    """Start Docker Desktop (if needed) and the observability compose stack in the background."""
    global _starting, _last_error, _last_stage

    current = get_observability_status()
    if current["status"] == "running":
        return current

    if os.getenv("PYTEST_CURRENT_TEST") or os.getenv("ENVIRONMENT", "").lower() == "test":
        return {**current, "status": "skipped", "stage": "test_environment"}

    if not _COMPOSE_FILE.is_file():
        return {**current, "status": "unavailable", "stage": "missing_compose_file"}

    with _state_lock:
        if not _starting:
            _starting = True
            _last_error = None
            _last_stage = "queued"
            threading.Thread(target=_startup_worker, name="observability-starter", daemon=True).start()

    return get_observability_status()
