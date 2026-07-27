from fastapi import FastAPI

from app.routes.bookings import router as bookings_router

app = FastAPI(title="shoot-scheduling-api (python)")


@app.get("/health")
def health():
    return {"ok": True, "service": "shoot-scheduling"}


app.include_router(bookings_router, prefix="/bookings")
