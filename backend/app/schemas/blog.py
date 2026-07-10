from pydantic import BaseModel
from typing import Optional, List

class PostSchema(BaseModel):
    texto: str
    imagens: Optional[List[str]] = None
    titulo: str

class EditarPostSchema(BaseModel):
    texto: str
    titulo: str