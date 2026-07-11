from typing import Optional
from pydantic import BaseModel, EmailStr

class NovoUsuarioSchema(BaseModel):
    email: EmailStr
    password: str
    role: str = "user"
    nome: Optional[str] = None
    sobrenome: Optional[str] = None

class LoginSchema(BaseModel):
    email: EmailStr
    password: str