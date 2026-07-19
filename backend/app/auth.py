from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from .models import User
from .schemas import UserRegister, UserResponse,ForgotPasswordRequest,ResetPasswordRequest
from .schemas import ProfileResponse, UpdateProfileRequest,ChangePasswordRequest
from .utils import hash_password
from .schemas import UserLogin
from .utils import verify_password
from .utils import (
    verify_password,
    create_access_token
)

from .schemas import (
    UserLogin,
    TokenResponse
)
from .utils import verify_password, create_access_token
from .schemas import UserLogin, TokenResponse

from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from .config import SECRET_KEY, ALGORITHM

import secrets
from datetime import datetime, timedelta

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="login"
)

@router.post("/register",response_model=UserResponse)
def userRegister(
    user: UserRegister,
    db: Session = Depends(get_db)
):
    if user.password != user.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="Passwords do not match"
        )

    # Check if email already exists
    existing_user = (
        db.query(User)
        .filter(User.email == user.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="User already exists"
        )

    # Hash password
    password_hash = hash_password(user.password)

    # Create user object
    new_user = User(
        name=user.name,
        email=user.email,
        password_hash=password_hash
    )

    # Save to database
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    user: UserLogin,
    db: Session = Depends(get_db)
):

    existing_user = (
        db.query(User)
        .filter(User.email == user.email)
        .first()
    )

    if not existing_user:
        raise HTTPException(
            status_code=404,
            detail="User does not exist. Please register first."
        )

    if not verify_password(
        user.password,
        existing_user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid password"
        )

    access_token = create_access_token(
    data={
        "user_id": existing_user.id,
        "role": existing_user.role
    }
)   
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": existing_user.role
    }

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        user_id = payload.get("user_id")

        if user_id is None:
            raise HTTPException(
                status_code=401,
                detail="Invalid token"
            )
    except JWTError:

        raise HTTPException(
            status_code=401,
            detail="Invalid token"
        )

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    user = (
        db.query(User)
        .filter(User.email == request.email)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=404,
            detail="Email not found"
        )
    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.reset_token_expiry = (
        datetime.utcnow()
        + timedelta(hours=1)
    )
    db.commit()
    reset_link = (
        f"http://127.0.0.1:5500/frontend/reset-password.html?token={token}"
    )
    print("\nRESET LINK:")
    print(reset_link)
    print()
    return {
        "message":
        "Password reset link generated"
    }



@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    if (
        request.new_password
        != request.confirm_password
    ):
        raise HTTPException(
            status_code=400,
            detail="Passwords do not match"
        )
    user = (
        db.query(User)
        .filter(
            User.reset_token
            == request.token
        )
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=400,
            detail="Invalid token"
        )
    if (
        user.reset_token_expiry
        < datetime.utcnow()
    ):
        raise HTTPException(
            status_code=400,
            detail="Token expired"
        )
    user.password_hash = hash_password(
        request.new_password
    )
    user.reset_token = None
    user.reset_token_expiry = None
    db.commit()
    return {
        "message":
        "Password reset successful"
    }



@router.get(
    "/me",
    response_model=UserResponse
)
def get_me(
    current_user: User = Depends(
        get_current_user
    )
):

    return current_user

def get_current_manager(
    current_user: User = Depends(
        get_current_user
    )
):

    if current_user.role != "manager":
        raise HTTPException(
            status_code=403,
            detail="Manager access only"
        )

    return current_user

@router.get(
    "/profile",
    response_model=ProfileResponse
)
def get_profile(
    current_user: User = Depends(
        get_current_user
    )
):
    return {
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "department": current_user.department
    }


@router.put("/profile")
def update_profile(
    data: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    current_user.name = data.name
    current_user.department = data.department
    db.commit()
    db.refresh(current_user)
    return {
        "message":
        "Profile updated successfully"
    }

@router.put("/change-password")
def change_password(
    data: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    if not verify_password(
        data.current_password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect"
        )
    if (
        data.new_password
        != data.confirm_password
    ):
        raise HTTPException(
            status_code=400,
            detail="Passwords do not match"
        )
    current_user.password_hash = (
        hash_password(
            data.new_password
        )
    )
    db.commit()
    return {
        "message":
        "Password changed successfully"
    }


