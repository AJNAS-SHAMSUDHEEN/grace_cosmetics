import uvicorn
import os
from dotenv import load_dotenv

load_dotenv()

if __name__ == "__main__":
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", 8000))
    print(f"🌸 Starting Grace Beauty Store API at http://{host}:{port}")
    print(f"📖 Swagger OpenAPI Docs at http://{host}:{port}/docs")
    uvicorn.run("app.main:app", host=host, port=port, reload=True)
