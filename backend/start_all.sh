#!/bin/bash

# Ensure we are in the project root (where this script is in backend/ but we want to run from ..)
# Actually let's assume this script is run from project root or handles it.
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$DIR")"
cd "$PROJECT_ROOT"

# Function to kill processes on exit
cleanup() {
    echo "Stopping servers..."
    kill $(jobs -p) 2>/dev/null
}
trap cleanup EXIT

echo "Starting Backend from $(pwd)..."
# Check if backend/venv exists
if [ -d "backend/venv" ]; then
    source backend/venv/bin/activate
fi
# Run module from root so 'backend' package is resolved
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

echo "Starting Frontend..."
cd frontend
# Clean install if needed? No, just run.
npm run dev -- --host --port 3000 &
FRONTEND_PID=$!

echo "Servers running."
wait $BACKEND_PID $FRONTEND_PID
