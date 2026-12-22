#!/bin/bash
# Stop only the services that launch_glide.sh started and recorded.

source "$(dirname "${BASH_SOURCE[0]}")/glide_services.sh"

stop_service() { # <service>
    local service="$1" pids i
    if [ ! -f "$RUN_DIR/$service.pid" ]; then
        echo "$service: not started by GLIDE; nothing to stop."
        return
    fi
    pids="$(service_pids "$service")"
    if [ -z "$pids" ]; then
        echo "$service: already stopped."
        forget_service "$service"
        return
    fi

    echo "$service: stopping..."
    kill -TERM $pids 2>/dev/null
    for ((i = 0; i < STOP_GRACE_SECONDS * 2; i++)); do
        service_running "$service" || break
        sleep 0.5
    done
    pids="$(service_pids "$service")"
    if [ -n "$pids" ]; then
        echo "$service: did not exit in ${STOP_GRACE_SECONDS}s; forcing."
        kill -KILL $pids 2>/dev/null
    fi
    forget_service "$service"
    echo "$service: stopped."
}

# Client connections other than this check; "unknown" if it cannot be read.
other_database_clients() {
    "$POSTGRES_BIN/psql" -h localhost -p 5432 -d postgres -Atc \
        "SELECT count(*) FROM pg_stat_activity WHERE backend_type = 'client backend' AND pid <> pg_backend_pid()" 2>/dev/null || echo unknown
}

stop_postgres() {
    local pid clients
    if [ ! -f "$RUN_DIR/postgres.pid" ]; then
        echo "postgres: not started by GLIDE; left as it is."
        return
    fi
    pid="$(recorded_pid postgres)"
    if [ -z "$pid" ] || [ "$(process_start_time "$pid")" != "$(sed -n 2p "$RUN_DIR/postgres.pid")" ]; then
        echo "postgres: the server GLIDE started is no longer running; left as it is."
        forget_service postgres
        return
    fi
    clients="$(other_database_clients)"
    if [ "$clients" != "0" ]; then
        echo "postgres: other applications may be connected ($clients); left running."
        return
    fi
    echo "postgres: started by GLIDE; quitting Postgres.app..."
    osascript -e 'quit app "Postgres"' >/dev/null 2>&1
    forget_service postgres
}

echo "GLIDE stop $(date)"
stop_service frontend
stop_service backend
stop_postgres
notify "GLIDE services have been stopped."
