# Use official slim Python runtime
FROM python:3.12-slim

WORKDIR /workspace

# Install system dependencies for packages like psycopg2
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code and pre-trained pickle models
COPY app/ ./app/
COPY ../model.pkl ./
COPY ../scaler.pkl ./
COPY run.py .

EXPOSE 8000

# Start server
CMD ["python", "run.py"]
