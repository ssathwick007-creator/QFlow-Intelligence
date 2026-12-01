from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api import queue, simulation, optimizer, scenarios, linear_algebra, reports

app = FastAPI(
    title="QFlow Intelligence API",
    description="Predictive Queue Analytics and Dynamic Resource Optimization Platform",
    version="1.0.0"
)

# Enable CORS for frontend Vite dev server and production builds
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all API routers
app.include_router(queue.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")
app.include_router(optimizer.router, prefix="/api")
app.include_router(scenarios.router, prefix="/api")
app.include_router(linear_algebra.router, prefix="/api")
app.include_router(reports.router, prefix="/api")

@app.get("/")
def root():
    return {
        "platform": "QFlow Intelligence",
        "tagline": "Predict congestion. Optimize resources. Improve flow.",
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
