from typing import Optional, List
from pydantic import BaseModel, EmailStr

class VinculoPessoaSchema(BaseModel):
    cod_identificacao: Optional[str] = None
    arvore_ids: Optional[List[int]] = None       # caminho (a): vincula agora
    associar_existente_id: Optional[int] = None  # caminho (c): usa uma linha já existente

class NovoUsuarioSchema(BaseModel):
    email: EmailStr
    password: str
    role: str = "user"
    nome: Optional[str] = None
    sobrenome: Optional[str] = None
    monitor: Optional[VinculoPessoaSchema] = None
    responsavel: Optional[VinculoPessoaSchema] = None

class LoginSchema(BaseModel):
    email: EmailStr
    password: str