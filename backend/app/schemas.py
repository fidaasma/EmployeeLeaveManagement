from pydantic import BaseModel, EmailStr, field_validator, model_validator
import re
from datetime import date, datetime
from typing import Optional


class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    confirm_password: str

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

       if len(value) < 8:
           raise ValueError("Password must be at least 8 characters long")

       if not re.search(r"[A-Z]", value):
           raise ValueError("Password must contain an uppercase letter")

       if not re.search(r"[a-z]", value):
            raise ValueError("Password must contain a lowercase letter")

       if not re.search(r"\d", value):
            raise ValueError("Password must contain a number")

       if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", value):
            raise ValueError("Password must contain a special character")

       return value

    


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    role: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str
    confirm_password: str


class LeaveCreate(BaseModel):
    leave_type: str
    duration_type: str
    half_day_session: Optional[str] = None

    start_date: date
    end_date: date
    reason: Optional[str] = None
    document_title: Optional[str] = None

class LeaveResponse(BaseModel):
    id: int
    user_id: int
    leave_type: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class LeaveDetail(BaseModel):
    id: int
    user_id: int
    leave_type: str
    duration_type: str
    half_day_session: Optional[str]
    start_date: date
    end_date: date
    leave_count: float
    reason: Optional[str]
    document_title: Optional[str]
    status: str
    manager_comment: Optional[str]
    cancellation_reason: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class LeaveCancel(BaseModel):
    cancellation_reason: Optional[str] = None

class LeaveApproval(BaseModel):
    manager_comment: Optional[str] = None

class LeaveBalance(BaseModel):
    total: float
    taken: float
    remaining: float

class LeaveBalanceResponse(BaseModel):
    casual: LeaveBalance
    sick: LeaveBalance
    wfh: LeaveBalance

class ManagerLeaveResponse(BaseModel):
    id: int
    employee_name: str
    employee_email: str
    leave_type: str
    duration_type: str
    half_day_session: str | None = None
    start_date: date
    end_date: date
    leave_count: float
    reason: str | None = None
    document_title: str | None = None
    status: str
    manager_comment: str | None  = None
    created_at: datetime
    class Config:
        from_attributes = True

class ManagerAction(BaseModel):
    manager_comment: str | None = None

class ManagerDashboardSummary(
    BaseModel
):
    pending: int
    approved: int
    rejected: int
    cancelled: int

class ProfileResponse(BaseModel):
    name: str
    email: EmailStr
    role: str
    department: Optional[str] = None

class UpdateProfileRequest(BaseModel):
    name: str
    department: Optional[str] = None

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str
    @field_validator("new_password")
    @classmethod
    def validate_password(cls, value):
        if len(value) < 8:
            raise ValueError(
                "Password must be at least 8 characters long"
            )
        if not re.search(r"[A-Z]", value):
            raise ValueError(
                "Password must contain an uppercase letter"
            )
        if not re.search(r"[a-z]", value):
            raise ValueError(
                "Password must contain a lowercase letter"
            )
        if not re.search(r"\d", value):
            raise ValueError(
                "Password must contain a number"
            )
        if not re.search(
            r"[!@#$%^&*(),.?\":{}|<>]",
            value
        ):
            raise ValueError(
                "Password must contain a special character"
            )
        return value
    
class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

class EditLeaveRequest(BaseModel):
    leave_type: str
    duration_type: str
    start_date: date
    end_date: date
    half_day_session: Optional[str] = None
    reason: Optional[str] = None
    document_title: Optional[str] = None