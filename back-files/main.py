from fastapi import FastAPI, HTTPException, Depends, Body
from sqlmodel import SQLModel, Field, Session, create_engine, select
from typing import Optional
from datetime import datetime
from models import User, Post, Like, Comment
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Query

DATABASE_URL = "sqlite:///skibidi.db"
engine = create_engine(DATABASE_URL, echo=True, connect_args={"check_same_thread": False})

app = FastAPI(title="Project Skibidi Cleanse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)


def init_db():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session

@app.post("/signup")
def signup(
    username: str = Body(...), 
    password: str = Body(...), 
    session: Session = Depends(get_session)
):
    existing = session.exec(select(User).where(User.username == username)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = User(username=username, password=password)
    session.add(user)
    session.commit()
    session.refresh(user)
    return {"user_id": user.id, "username": user.username}


@app.post("/login")
def login(
    username: str = Body(...), 
    password: str = Body(...), 
    session: Session = Depends(get_session)
):
    user = session.exec(
        select(User).where(User.username == username).where(User.password == password)
    ).first()
    if not user:
        raise HTTPException(status_code=400, detail="Invalid username or password")
    return {"user_id": user.id, "username": user.username}


@app.post("/posts")
def create_post(
    user_id: int = Body(...),
    content: str = Body(...),
    session: Session = Depends(get_session)
):
    post = Post(user_id=user_id, content=content)
    session.add(post)
    session.commit()
    session.refresh(post)
    return post

@app.get("/posts")
def get_posts(user_id: Optional[int] = None, session: Session = Depends(get_session)):
    posts = session.exec(select(Post)).all()
    result = []
    for p in posts:
        likes = session.exec(select(Like).where(Like.post_id == p.id)).all()
        comments = session.exec(select(Comment).where(Comment.post_id == p.id)).all()

        liked_by_user = any(l.user_id == user_id for l in likes) if user_id else False
        result.append({
            "id": p.id,
            "user_id": p.user_id,
            "username": session.get(User, p.user_id).username,
            "content": p.content,
            "created_at": p.created_at,
            "likes": len(likes),
            "comments": len(comments),
            "is_shared": p.is_shared,
            "user_liked": liked_by_user
        })
    return result


@app.post("/posts/{post_id}/like")
def like_post(
    post_id: int,
    user_id: int = Query(...),  # <-- accept from query
    session: Session = Depends(get_session)
):
    existing = session.exec(select(Like).where(Like.post_id == post_id, Like.user_id == user_id)).first()
    if existing:
        session.delete(existing)
        session.commit()
        return {"liked": False}
    like = Like(post_id=post_id, user_id=user_id)
    session.add(like)
    session.commit()
    return {"liked": True}

@app.get("/posts/{post_id}/comments")
def get_comments(post_id: int, session: Session = Depends(get_session)):
    comments = session.exec(select(Comment).where(Comment.post_id == post_id)).all()
    result = []
    for c in comments:
        user = session.get(User, c.user_id)
        result.append({
            "id": c.id,
            "user_id": c.user_id,
            "username": user.username if user else "Anonymous",
            "content": c.content,
            "created_at": c.created_at
        })
    return result

@app.post("/posts/{post_id}/comments")
def add_comment(
    post_id: int,
    user_id: int = Body(...),
    content: str = Body(...),
    session: Session = Depends(get_session)
):
    comment = Comment(post_id=post_id, user_id=user_id, content=content)
    session.add(comment)
    session.commit()
    session.refresh(comment)
    return comment


init_db()
