from pydantic import BaseModel, EmailStr

class NovoUsuarioSchema(BaseModel):
    email: EmailStr
    password: str
    role: str = "user"

class LoginSchema(BaseModel):
    email: EmailStr
    password: str