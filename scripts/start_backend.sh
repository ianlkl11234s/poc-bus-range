#!/bin/bash
# Start the backend server

cd "$(dirname "$0")/../backend"

# Activate virtual environment if it exists
if [ -d "../venv" ]; then
    source ../venv/bin/activate
fi

# Run the server
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
