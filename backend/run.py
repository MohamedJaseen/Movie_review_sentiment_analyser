import os
import sys
import uvicorn

# Append current directory to system path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

if __name__ == "__main__":
    # Force 0.0.0.0 in Render production environment to prevent port binding issues
    host = "0.0.0.0" if os.environ.get("RENDER") else os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", 8000))
    # Disable hot reload in production to optimize performance on Render
    reload = os.environ.get("ENVIRONMENT", "development") == "development" and not os.environ.get("RENDER")
    uvicorn.run("app.main:app", host=host, port=port, reload=reload)
