from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import Optional

from app.core.database import get_session
from app.core.security import require_role, hash_password
from app.models import User, Role
from app.schemas import UserOut, UserCreate

router = APIRouter(prefix="/users", tags=["Users (Admin)"])


@router.get("/", response_model=list[UserOut])
def list_users(
    session: Session = Depends(get_session),
    _admin: dict = Depends(require_role("admin")),
):
    """Lấy danh sách tất cả người dùng. Chỉ admin."""
    users = session.exec(select(User)).all()
    return [UserOut(id=str(u.id), username=u.username, role_id=u.role_id) for u in users]


@router.get("/{user_id}", response_model=UserOut)
def get_user(
    user_id: str,
    session: Session = Depends(get_session),
    _admin: dict = Depends(require_role("admin")),
):
    """Lấy thông tin một người dùng theo ID."""
    import uuid
    user = session.get(User, uuid.UUID(user_id))
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")
    return UserOut(id=str(user.id), username=user.username, role_id=user.role_id)


@router.put("/{user_id}/role")
def update_user_role(
    user_id: str,
    role_id: int,
    session: Session = Depends(get_session),
    _admin: dict = Depends(require_role("admin")),
):
    """Thay đổi role của người dùng. Chỉ admin."""
    import uuid
    user = session.get(User, uuid.UUID(user_id))
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")
    role = session.get(Role, role_id)
    if not role:
        raise HTTPException(status_code=404, detail="Không tìm thấy role")
    user.role_id = role_id
    session.add(user)
    session.commit()
    return {"message": f"Đã cập nhật role người dùng '{user.username}' thành '{role.name}'"}


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    session: Session = Depends(get_session),
    _admin: dict = Depends(require_role("admin")),
):
    """Xóa người dùng. Chỉ admin."""
    import uuid
    user = session.get(User, uuid.UUID(user_id))
    if not user:
        raise HTTPException(status_code=404, detail="Không tìm thấy người dùng")
    session.delete(user)
    session.commit()


@router.get("/roles/", response_model=list[dict])
def list_roles(session: Session = Depends(get_session)):
    """Lấy danh sách tất cả vai trò."""
    roles = session.exec(select(Role)).all()
    return [{"id": r.id, "name": r.name} for r in roles]
