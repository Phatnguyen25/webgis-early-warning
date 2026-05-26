from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.core.database import get_session
from app.core.security import hash_password, verify_password, create_access_token
from app.models import User, Role
from app.schemas import LoginRequest, TokenResponse, UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, session: Session = Depends(get_session)):
    """Đăng nhập và lấy JWT token."""
    user = session.exec(select(User).where(User.username == payload.username)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Tên đăng nhập hoặc mật khẩu không đúng"
        )

    # Lấy tên role để gắn vào token
    role = session.get(Role, user.role_id)
    token_data = {
        "sub": str(user.id),
        "username": user.username,
        "role": role.name if role else "viewer"
    }
    token = create_access_token(token_data)
    return TokenResponse(access_token=token)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, session: Session = Depends(get_session)):
    """Đăng ký tài khoản mới (mặc định role: viewer)."""
    existing = session.exec(select(User).where(User.username == payload.username)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Tên đăng nhập đã tồn tại")

    # Nếu không truyền role_id, tự lấy role 'viewer'
    role_id = payload.role_id
    if not role_id:
        viewer_role = session.exec(select(Role).where(Role.name == "viewer")).first()
        role_id = viewer_role.id if viewer_role else None

    user = User(
        username=payload.username,
        password_hash=hash_password(payload.password),
        role_id=role_id
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return UserOut(id=str(user.id), username=user.username, role_id=user.role_id)
