from pydantic import BaseModel
from typing import Optional, List

class PostSchema(BaseModel):
    texto: str
    imagens: Optional[List[str]] = None

class EditarPostSchema(BaseModel):
    texto: str