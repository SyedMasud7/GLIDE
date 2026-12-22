#!/bin/bash
# Start PostgreSQL (if needed), the FastAPI backend and the Vite frontend.
#
# Services that are already running are reused and are not recorded, so
# stop_glide.sh leaves them alone. Optional environment variables:
#   GLIDE_PYTHON          Python interpreter for the backend
#   GLIDE_BACKEND_PORT    default 8000
#   GLIDE_FRONTEND_PORT   default 5173
#   GLIDE_QUIET=1         no notifications, dialogs or browser window

source "$(dirname "${BASH_SOURCE[0]}")/glide_services.sh"
mkdir -p "$RUN_DIR"

DEFAULT_PYTHON="/Library/Frameworks/Python.framework/Versions/3.13/bin/python3"
if [ -n "$GLIDE_PYTHON" ]; then PYTHON="$GLIDE_PYTHON"
elif [ -x "$PROJECT_ROOT/backend/.venv/bin/python" ]; then PYTHON="$PROJECT_ROOT/backend/.venv/bin/python"
elif [ -x "$DEFAULT_PYTHON" ]; then PYTHON="$DEFAULT_PYTHON"
else PYTHON="python3"
fi

wait_for() { # <seconds> <command...>
    local attempts="$1" i
    shift
    for ((i = 0; i < attempts; i++)); do
        "$@" && return 0
        sleep 1
    done
    return 1
}

# Start a command in its own process group and record it as GLIDE's.
start_service() { # <service> <directory> <command...>
    local service="$1" directory="$2" pid
    shift 2
    cd "$directory" || fail "Missing folder: $directory"
    set -m
    nohup "$@" > "$LOG_DIR/$service.log" 2>&1 < /dev/null &
    pid=$!
    set +m
    record_service "$service" "$pid"
    echo "Started $service (PID $pid)."
}

start_postgres() {
    if postgres_ready; then
        echo "PostgreSQL is already running; GLIDE will not manage it."
        return
    fi
    echo "Starting Postgres.app..."
    open -a "Postgres" || fail "Postgres.app could not be opened."
    wait_for 60 postgres_ready || fail "PostgreSQL did not start in time."
    record_service postgres "$(postgres_pid)"
    echo "PostgreSQL started by GLIDE."
}

start_backend() {
    if port_in_use "$BACKEND_PORT"; then
        wait_for 5 backend_is_glide || fail "Port $BACKEND_PORT is used by $(describe_port_owner "$BACKEND_PORT"), which is not GLIDE. Close it and try again."
        echo "The GLIDE backend is already running."
        return
    fi
    start_service backend "$PROJECT_ROOT/backend" \
        "$PYTHON" -m uvicorn app.main:app --reload --host 127.0.0.1 --port "$BACKEND_PORT"
    wait_for 45 backend_is_glide || fail "The GLIDE backend did not start. See backend.log."
}

start_frontend() {
    if port_in_use "$FRONTEND_PORT"; then
        wait_for 5 frontend_is_glide || fail "Port $FRONTEND_PORT is used by $(describe_port_owner "$FRONTEND_PORT"), which is not GLIDE. Close it and try again."
        echo "The GLIDE frontend is already running."
        return
    fi
    start_service frontend "$PROJECT_ROOT/frontend" \
        npm run dev -- --port "$FRONTEND_PORT" --strictPort
    wait_for 60 frontend_is_glide || fail "The GLIDE frontend did not start. See frontend.log."
}

echo "GLIDE launch $(date)"
start_postgres
start_backend
start_frontend
[ -n "$GLIDE_QUIET" ] || open "http://localhost:$FRONTEND_PORT"
notify "GLIDE is running."
