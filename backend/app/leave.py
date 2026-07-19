from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File
)
import os,shutil,uuid
from sqlalchemy.orm import Session
from datetime import date,timedelta
from .database import get_db
from .models import Leave
from .models import User
from .schemas import (
    LeaveCreate,
    LeaveResponse,
    LeaveDetail,
    LeaveBalanceResponse,
    LeaveBalance,
    LeaveCancel,
    ManagerLeaveResponse,
    ManagerAction,
    ManagerDashboardSummary,
    EditLeaveRequest
)
from .auth import get_current_user,get_current_manager

router = APIRouter(
    tags=["Leave Management"]
)


def calculate_leave_days(
        start_date,
        end_date
):
    count = 0
    current = start_date
    while current <= end_date:
        if current.weekday() < 5:
            count += 1
        current += timedelta(days=1)
    return count




#leave apply api
@router.post(
    "/apply-leave",
    response_model=LeaveResponse
)
def apply_leave(
    leave: LeaveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    if leave.start_date > leave.end_date:
        raise HTTPException(
        status_code=400,
        detail="Start date cannot be after end date"
    )

    if leave.start_date < date.today():
        raise HTTPException(
        status_code=400,
        detail="Past dates are not allowed"
    )

    if leave.duration_type == "Half Day":

        if not leave.half_day_session:
            raise HTTPException(
                status_code=400,
                detail="AN/FN is required for half day leave"
            )

        leave_count = 0.5


    else:
        leave_count = calculate_leave_days(
        leave.start_date,
        leave.end_date
    )

    overlapping_leave = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,

        Leave.status.in_(
            ["Pending", "Approved"]
        ),

        Leave.start_date <= leave.end_date,

        Leave.end_date >= leave.start_date
    )
    .first()
)
        
    if overlapping_leave:

        if overlapping_leave.status == "Pending":

            raise HTTPException(
                status_code=400,
                detail="Already applied for leave during this period"
            )

        if overlapping_leave.status == "Approved":

            raise HTTPException(
                status_code=400,
                detail="Leave already approved during this period"
            )
    # Leave Balance Validation

    approved_leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.leave_type == leave.leave_type,
        Leave.status == "Approved"
    )
    .all()
)
    taken_leaves = sum(
    item.leave_count
    for item in approved_leaves
)

    remaining_balance = 12 - taken_leaves

    if leave_count > remaining_balance:
        raise HTTPException(
        status_code=400,
        detail=(
            f"Insufficient {leave.leave_type} leave balance. "
            f"Remaining: {remaining_balance}, "
            f"Requested: {leave_count}"
        )
    )

    new_leave = Leave(
        user_id=current_user.id,
        leave_type=leave.leave_type,
        duration_type=leave.duration_type,
        half_day_session=leave.half_day_session,
        start_date=leave.start_date,
        end_date=leave.end_date,
        leave_count=leave_count,
        reason=leave.reason,
        document_title=leave.document_title,
        status="Pending"
    )
        
    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)

    return new_leave


#get my leaves api
@router.get(
    "/my-leaves",
    response_model=list[LeaveDetail]
)
def get_my_leaves(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id
    )
    .all()
)
    return leaves

#show leave balance
@router.get(
    "/leave-balance",
    response_model=LeaveBalanceResponse
)
def get_leave_balance(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    approved_casual_leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.leave_type == "Casual",
        Leave.status == "Approved"
    )
    .all()
)

    casual_taken = sum(
        leave.leave_count
        for leave in approved_casual_leaves
    )
    casual_remaining = 12 - casual_taken


    approved_sick_leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.leave_type == "Sick",
        Leave.status == "Approved"
    )
    .all()
)

    sick_taken = sum(
        leave.leave_count
        for leave in approved_sick_leaves
    )
    sick_remaining = 12 - sick_taken


    approved_wfh_leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.leave_type == "WFH",
        Leave.status == "Approved"
    )
    .all()
)
    wfh_taken = sum(
        leave.leave_count
        for leave in approved_wfh_leaves
    )
    wfh_remaining = 12 - wfh_taken

    return {
    "casual": {
        "total": 12,
        "taken": casual_taken,
        "remaining": casual_remaining
    },
    "sick": {
        "total": 12,
        "taken": sick_taken,
        "remaining": sick_remaining
    },
    "wfh": {
        "total": 12,
        "taken": wfh_taken,
        "remaining": wfh_remaining
    }
}


@router.put(
    "/leave/{leave_id}/cancel"
)
def cancel_leave(
    leave_id: int,
    cancel_data: LeaveCancel,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    leave = (
    db.query(Leave)
    .filter(
        Leave.id == leave_id
    )
    .first()
)
    if not leave:
        raise HTTPException(
        status_code=404,
        detail="Leave not found"
    )
    if leave.user_id != current_user.id:
        raise HTTPException(
        status_code=403,
        detail="You cannot cancel this leave"
    )
    if leave.status == "Rejected":
        raise HTTPException(
        status_code=400,
        detail="Rejected leave cannot be cancelled"
    )

    if leave.status == "Cancelled":
        raise HTTPException(
        status_code=400,
        detail="Leave already cancelled"
        )
    
    leave.status = "Cancelled"
    leave.cancellation_reason = (
        cancel_data.cancellation_reason
)
    db.commit()
    db.refresh(leave)
    return {
    "message": "Leave cancelled successfully"
}


@router.get(
    "/manager/pending-leaves",response_model=list[ManagerLeaveResponse]

)
def get_pending_leaves(
    db: Session = Depends(get_db),
    current_manager: User = Depends(
        get_current_manager
    )
):
    pending_leaves = (
    db.query(Leave)
    .filter(
        Leave.status == "Pending"
    )
    .all()
)
    
    
    result = []
    for leave in pending_leaves:
        result.append(
            {
                "id": leave.id,
                "employee_name": leave.user.name,
                "employee_email": leave.user.email,
                "leave_type": leave.leave_type,
                "duration_type": leave.duration_type,
                "half_day_session": leave.half_day_session,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "leave_count": leave.leave_count,
                "reason": leave.reason,
                "document_title": leave.document_title,
                "status": leave.status,
                "manager_comment": leave.manager_comment,
                "created_at": leave.created_at
            }
        )

    return result

@router.put(
    "/manager/approve/{leave_id}"
)
def approve_leave(
    leave_id: int,
    action: ManagerAction,
    db: Session = Depends(get_db),
    current_manager: User = Depends(
        get_current_manager
    )
):
    leave = (
    db.query(Leave)
    .filter(
        Leave.id == leave_id
    )
    .first()
)
    if not leave:
        raise HTTPException(
        status_code=404,
        detail="Leave not found"
    )
    if leave.status != "Pending":
        raise HTTPException(
        status_code=400,
        detail="Only pending leaves can be approved"
    )
    leave.status = "Approved"
    leave.manager_comment = (
    action.manager_comment
)
    db.commit()
    db.refresh(leave)
    return {
    "message":
    "Leave approved successfully"
}

@router.put(
    "/manager/reject/{leave_id}"
)
def reject_leave(
    leave_id: int,
    action: ManagerAction,
    db: Session = Depends(get_db),
    current_manager: User = Depends(
        get_current_manager
    )
):
    leave = (
    db.query(Leave)
    .filter(
        Leave.id == leave_id
    )
    .first()
)
    if not leave:
        raise HTTPException(
        status_code=404,
        detail="Leave not found"
    )
    if leave.status != "Pending":
        raise HTTPException(
        status_code=400,
        detail="Only pending leaves can be rejected"
    )
    if (
    not action.manager_comment
    or
    not action.manager_comment.strip()
):
        raise HTTPException(
        status_code=400,
        detail="Manager comment is required for rejection"
    )
    leave.status = "Rejected"
    leave.manager_comment = (
    action.manager_comment
)
    db.commit()
    db.refresh(leave)
    return {
    "message":
    "Leave rejected successfully"
}


@router.get(
    "/manager/all-leaves",
    response_model=list[ManagerLeaveResponse]
)
def get_all_leaves(
    db: Session = Depends(get_db),
    current_manager: User = Depends(
        get_current_manager
    )
):
    all_leaves = (
        db.query(Leave)
        .all()
    )
    result = []
    for leave in all_leaves:
        result.append(
            {
                "id": leave.id,
                "employee_name": leave.user.name,
                "employee_email": leave.user.email,
                "leave_type": leave.leave_type,
                "duration_type": leave.duration_type,
                "half_day_session": leave.half_day_session,
                "start_date": leave.start_date,
                "end_date": leave.end_date,
                "leave_count": leave.leave_count,
                "reason": leave.reason,
                "document_title": leave.document_title,
                "status": leave.status,
                "manager_comment": leave.manager_comment,
                "created_at": leave.created_at
            }
        )

    return result

@router.get(
    "/manager/dashboard-summary",
    response_model=ManagerDashboardSummary
)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_manager: User = Depends(
        get_current_manager
    )
):
    pending = (
        db.query(Leave)
        .filter(
            Leave.status == "Pending"
        )
        .count()
    )
    approved = (
        db.query(Leave)
        .filter(
            Leave.status == "Approved"
        )
        .count()
    )
    rejected = (
        db.query(Leave)
        .filter(
            Leave.status == "Rejected"
        )
        .count()
    )
    cancelled = (
        db.query(Leave)
        .filter(
            Leave.status == "Cancelled"
        )
        .count()
    )
    return {
        "pending": pending,
        "approved": approved,
        "rejected": rejected,
        "cancelled": cancelled
    }


@router.put(
    "/leave/{leave_id}/edit"
)
def edit_leave(
    leave_id: int,
    leave_data: EditLeaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    )
):
    existing_leave = (
    db.query(Leave)
    .filter(
        Leave.id == leave_id,
        Leave.user_id == current_user.id
    )
    .first()
)
    if not existing_leave:
        raise HTTPException(
        status_code=404,
        detail="Leave not found"
    )
    if existing_leave.status != "Pending":
        raise HTTPException(
        status_code=400,
        detail="Only pending leaves can be edited"
    )
    if (
    leave_data.start_date >
    leave_data.end_date
):
        raise HTTPException(
        status_code=400,
        detail="Start date cannot be after end date"
    )
    if leave_data.start_date < date.today():
        raise HTTPException(
        status_code=400,
        detail="Past dates are not allowed"
    )
    if leave_data.duration_type == "Half Day":
        if not leave_data.half_day_session:
            raise HTTPException(
            status_code=400,
            detail="AN/FN is required for half day leave"
        )
        leave_count = 0.5

    else:
        leave_count = calculate_leave_days(
        leave_data.start_date,
        leave_data.end_date
    )
    overlapping_leave = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.id != leave_id,
        Leave.status.in_(
            ["Pending", "Approved"]
        ),
        Leave.start_date <= leave_data.end_date,
        Leave.end_date >= leave_data.start_date
    )
    .first()
)
    if overlapping_leave:

        if overlapping_leave.status == "Pending":
            raise HTTPException(
            status_code=400,
            detail="Already applied for leave during this period"
        )
        if overlapping_leave.status == "Approved":
            raise HTTPException(
            status_code=400,
            detail="Leave already approved during this period"
        )
    approved_leaves = (
    db.query(Leave)
    .filter(
        Leave.user_id == current_user.id,
        Leave.leave_type == leave_data.leave_type,
        Leave.status == "Approved"
    )
    .all()
)

    taken_leaves = sum(
        item.leave_count
        for item in approved_leaves
    )

    remaining_balance = 12 - taken_leaves

    if leave_count > remaining_balance:
        raise HTTPException(
        status_code=400,
        detail=(
            f"Insufficient {leave_data.leave_type} leave balance. "
            f"Remaining: {remaining_balance}, "
            f"Requested: {leave_count}"
        )
    )
    existing_leave.leave_type = (
    leave_data.leave_type
)
    existing_leave.duration_type = (
        leave_data.duration_type
    )
    existing_leave.start_date = (
        leave_data.start_date
    )
    existing_leave.end_date = (
        leave_data.end_date
    )
    existing_leave.half_day_session = (
        leave_data.half_day_session
    )
    existing_leave.reason = (
        leave_data.reason
    )
    existing_leave.document_title = (
        leave_data.document_title
    )
    existing_leave.leave_count = (
        leave_count
    )
    db.commit()
    db.refresh(existing_leave)
    return {
        "message":
        "Leave updated successfully"
    }

@router.post("/upload-document")
def upload_document(
    file: UploadFile = File()
):

    allowed_types = [
        "application/pdf",
        "image/png",
        "image/jpeg"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, PNG, JPG allowed"
        )

    upload_dir = os.path.join(
    os.getcwd(),
    "uploads"
)

    os.makedirs(
        upload_dir,
        exist_ok=True
    )

    unique_name = (
        f"{uuid.uuid4()}_"
        f"{file.filename}"
    )

    file_path = os.path.join(
        upload_dir,
        unique_name
    )
    print("Saving file to:", upload_dir)
    with open(
        file_path,
        "wb"
    ) as buffer:

        shutil.copyfileobj(
            file.file,
            buffer
        )

    return {
        "filename": file.filename,
        "path": file_path
    }