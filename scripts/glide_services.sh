#!/bin/bash
# Shared helpers for launch_glide.sh and stop_glide.sh.
#
# Ownership model
# ---------------
# Launch starts each service in its own process group and records the group
# leader's PID and start time in logs/run/<service>.pid. Stop acts only on
# those records. Ports are never used to decide what to terminate, so another
# application that happens to use 8000 or 5173 is left alone.

PROJECT_ROOT="${PROJECT_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
LOG_DIR="${GLIDE_LOG_DIR:-$PROJECT_ROOT/logs}"
RUN_DIR="$LOG_DIR/run"
BACKEND_PORT="${GLIDE_BACKEND_PORT:-8000}"
FRONTEND_PORT="${GLIDE_FRONTEND_PORT:-5173}"
POSTGRES_BIN="/Applications/Postgres.app/Contents/Versions/latest/bin"
STOP_GRACE_SECONDS=10

# Finder starts apps with a minimal PATH; add the usual developer locations.
export PATH="$HOME/.local/bin:$HOME/.nvm/current/bin:$HOME/.asdf/shims:$HOME/.volta/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"

# The start time distinguishes our process from a later one that reused its PID.
process_start_time() { LC_ALL=C ps -p "$1" -o lstart= 2>/dev/null | xargs; }

record_service() { # <service> <pid>
    mkdir -p "$RUN_DIR"
    printf '%s\n%s\n' "$2" "$(process_start_time "$2")" > "$RUN_DIR/$1.pid"
}

forget_service() { rm -f "$RUN_DIR/$1.pid"; }

recorded_pid() { sed -n 1p "$RUN_DIR/$1.pid" 2>/dev/null; }

# Print the PIDs that belong to a recorded service, or nothing.
service_pids() { # <service>
    local pid started pids member cwd
    pid="$(recorded_pid "$1")"
    [[ "$pid" =~ ^[0-9]+$ ]] || return 0
    started="$(sed -n 2p "$RUN_DIR/$1.pid")"
    pids="$(pgrep -g "$pid" 2>/dev/null)"

    if kill -0 "$pid" 2>/dev/null; then
        # The PID is in use: it is ours only if the start time also matches.
        [ "$(process_start_time "$pid")" = "$started" ] || return 0
        echo "$pids"
        return 0
    fi

    # The leader is gone. Keep only orphaned members still running inside GLIDE.
    for member in $pids; do
        cwd="$(lsof -a -p "$member" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')"
        case "$cwd" in "$PROJECT_ROOT"|"$PROJECT_ROOT"/*) echo "$member" ;; esac
    done
}

service_running() { [ -n "$(service_pids "$1")" ]; }

port_in_use() { lsof -nP -iTCP:"$1" -sTCP:LISTEN -t >/dev/null 2>&1; }

describe_port_owner() { # <port>
    local pid
    pid="$(lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null | head -n 1)"
    [ -n "$pid" ] && echo "$(ps -p "$pid" -o comm= | awk -F/ '{print $NF}') (PID $pid)"
}

# Identify GLIDE by its responses, not by the port it uses.
backend_is_glide() {
    curl -s --max-time 3 "http://127.0.0.1:$BACKEND_PORT/health" 2>/dev/null | grep -q '"service":"GLIDE"'
}
frontend_is_glide() {
    curl -s --max-time 3 "http://localhost:$FRONTEND_PORT/" 2>/dev/null | grep -q '<title>GLIDE</title>'
}

postgres_ready() {
    if [ -x "$POSTGRES_BIN/pg_isready" ]; then
        "$POSTGRES_BIN/pg_isready" -q -h localhost -p 5432
    else
        nc -z localhost 5432 >/dev/null 2>&1
    fi
}

# PID of the PostgreSQL server that owns port 5432.
postgres_pid() { lsof -nP -iTCP:5432 -sTCP:LISTEN -t 2>/dev/null | head -n 1; }

notify() { # <message>
    echo "$1"
    [ -n "$GLIDE_QUIET" ] || osascript -e "display notification \"$1\" with title \"GLIDE\"" >/dev/null 2>&1
    return 0
}

fail() { # <message>
    echo "ERROR: $1"
    [ -n "$GLIDE_QUIET" ] || osascript -e "display dialog \"$1\n\nLog: $LOG_DIR/launcher.log\" buttons {\"OK\"} default button \"OK\" with icon stop" >/dev/null 2>&1
    exit 1
}
