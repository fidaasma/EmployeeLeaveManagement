from fastapi import FastAPI
from .database import engine
from .models import User
from .database import Base
from .auth import router as auth_router
from . import leave
from fastapi.middleware.cors import CORSMiddleware

from app.leave import router as leave_router
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


Base.metadata.create_all(bind=engine)

app.include_router(auth_router)
app.include_router(
    leave_router,
    tags=["Leaves"]
)

@app.get("/")
def home():
    return {"message":"Leave Management System"}