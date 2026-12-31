from fastapi import FastAPI

from app.routers.categories import router as categories_router
from app.routers.projects import router as projects_router
from app.routers.tasks import router as tasks_router
from app.routers.recycle_bin import router as recycle_bin_router

app = FastAPI(
    title="Task Management System API",
    description="Backend API for managing personal tasks and projects.",
    version="1.0.0",
)

app.include_router(categories_router)
app.include_router(projects_router)
app.include_router(tasks_router)
app.include_router(recycle_bin_router)

@app.get("/")
def root():
    return {
        "message": "Task Management System API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
