from fastapi import FastAPI

app = FastAPI(
    title="Task Management System API",
    description="Backend API for managing personal tasks and projects.",
    version="1.0.0",
)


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

