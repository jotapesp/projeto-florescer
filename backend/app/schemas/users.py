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

class EditarVinculoPessoaSchema(BaseModel):
    nome: Optional[str] = None
    cod_identificacao: Optional[str] = None
    arvore_ids: Optional[List[int]] = None       # lista final desejada (sincroniza, não só adiciona)
    associar_existente_id: Optional[int] = None  # só usado se o usuário AINDA NÃO tem linha própria

class EditarVinculosUsuarioSchema(BaseModel):
    monitor: Optional[EditarVinculoPessoaSchema] = None
    responsavel: Optional[EditarVinculoPessoaSchema] = None
