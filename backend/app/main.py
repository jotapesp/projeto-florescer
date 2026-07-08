import uuid
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from app.utils.image_helper import compress_image
from app.database import supabase

app = FastAPI(
    title="Florescer do Amanhã API",
    description="Backend para monitoramento do plantio de árvores",
    version="0.1.0"
)

@app.get("/")
def read_root():
    return {"status": "online", "projeto": "Florescer do Amanhã"}

@app.post("/api/arvores")
async def cadastrar_arvore(
    especie: str = Form(...),
    nome_crianca: str = Form(...),
    escola: str = Form(...),
    comunidade: str = Form(None),
    foto: UploadFile = File(...)
):
    try:
        foto_original_bytes = await foto.read()
        tamanho_original = len(foto_original_bytes) / 1024

        # aplicar compressao
        foto_comprimida_bytes = compress_image(foto_original_bytes)
        tamanho_final = len(foto_comprimida_bytes) / 1024
        extensao = "jpg"
        nome_arquivo = f"{uuid.uuid4()}.{extensao}"

        storage_response = supabase.storage.from_("fotos-arvores").upload(
            path=nome_arquivo,
            file=foto_comprimida_bytes,
            file_options={"content-type": "image/jpeg"}
        )

        url_foto = supabase.storage.from_("fotos-arvores").get_public_url(nome_arquivo)
        dados_insercao = {
            "especie": especie,
            "nome_crianca": nome_crianca,
            "escola": escola,
            "comunidade": comunidade,
            "url_foto_inicial": url_foto
        }

        banco_response = supabase.table("arvores").insert(dados_insercao).execute()

        return {
            "mensagem": "Árvore cadastrada",
            "dados": banco_response.data[0],
            "dados_arvore": {
                "especie": especie,
                "nome_crianca": nome_crianca,
                "escola": escola,
                "comunidade": comunidade
            },
            "performance_imagem": {
                "nome_arquivo": foto.filename,
                "tamanho_original_kb": round(tamanho_original, 2),
                "tamanho_comprimido_kb": round(tamanho_final, 2),
                "reducao_percentual": f"{round((1 - (tamanho_final/tamanho_original))*100, 2)}%"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")
    
@app.get("/api/arvores")
async def listar_arvores():
    try:
        banco_response = supabase.table("arvores").select("*").execute()

        return {
            "status": "sucesso",
            "quantidade": len(banco_response.data),
            "arvores": banco_response.data
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar árvores: {str(e)}")

@app.get("/api/arvore/{arvore_id}")
async def buscar_arvore(arvore_id: int):
    try:
        banco_response = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
    
        return {
            "status": "sucesso",
            "arvore": banco_response.data
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar árvore: {str(e)}")


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}