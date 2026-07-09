import uuid
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from app.utils.image_helper import compress_image
from app.database import supabase, novo_client_autenticacao
from app.schemas.users import NovoUsuarioSchema, LoginSchema

app = FastAPI(
    title="Florescer do Amanhã API",
    description="Backend para monitoramento do plantio de árvores",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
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
    foto: UploadFile = File(...),
    x_usuario_id: str = Header(None, description="ID do usuário logado que está cadastrando a árvore")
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
            "url_foto_inicial": url_foto,
            "cadastrado_por": x_usuario_id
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
async def listar_arvores(cadastrado_por: str = None):
    try:
        query = supabase.table("arvores").select("*")
        if cadastrado_por:
            query = query.eq("cadastrado_por", cadastrado_por)
        banco_response = query.order("created_at", desc=True).execute()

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

@app.get("/api/arvore/{arvore_id}/historico")
async def listar_historico(arvore_id: int):
    try:
        banco_response = (
            supabase.table("historico_arvore")
            .select("*")
            .eq("arvore_id", arvore_id)
            .order("data_atualizacao", desc=True)
            .execute()
        )

        return {
            "status": "sucesso",
            "historico": banco_response.data
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar histórico: {str(e)}")

@app.post("/api/arvore/{arvore_id}/historico")
async def adicionar_foto_historico(
    arvore_id: int,
    comentario: str = Form(None),
    foto: UploadFile = File(...),
    x_usuario_id: str = Header(..., description="ID do usuário logado que está adicionando a foto")
):
    try:
        foto_original_bytes = await foto.read()
        foto_comprimida_bytes = compress_image(foto_original_bytes)
        nome_arquivo = f"{uuid.uuid4()}.jpg"

        supabase.storage.from_("fotos-arvores").upload(
            path=nome_arquivo,
            file=foto_comprimida_bytes,
            file_options={"content-type": "image/jpeg"}
        )

        url_foto = supabase.storage.from_("fotos-arvores").get_public_url(nome_arquivo)
        dados_insercao = {
            "arvore_id": arvore_id,
            "url_foto": url_foto,
            "comentario": comentario
        }

        banco_response = supabase.table("historico_arvore").insert(dados_insercao).execute()

        return {
            "mensagem": "Foto de acompanhamento adicionada",
            "dados": banco_response.data[0]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao adicionar foto de acompanhamento: {str(e)}")


@app.post("/api/admin/usuarios")
async def cadastrar_usuario(
    dados: NovoUsuarioSchema, 
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):

    supabase_admin = supabase
    try:
        checa_perfil = supabase_admin.table("perfis").select("role").eq("id", x_usuario_id).execute()

        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores podem cadastrar novos usuários."

            )
        
        resposta_auth = supabase_admin.auth.admin.create_user({
            "email": dados.email,
            "password": dados.password,
            "email_confirm": True
        })

        if dados.role == "admin":
            supabase_admin.table("perfis").update({"role": "admin"}).eq("id", resposta_auth.user.id).execute()
        
        return {
            "mensagem": f"Usuário {dados.email} cadastrado com sucesso!",
            "id": resposta_auth.user.id
        }
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao criar usuário: {str(e)}")
    

@app.get("/api/admin/galeria")
async def listar_fotos(
        x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
        cadastrado_por: str = None
):
     
    supabase_admin = supabase
    try:
        checa_perfil = supabase_admin.table("perfis").select("role").eq("id", x_usuario_id).execute()

        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Acesso restrito a administradores."
            )
        
        query = supabase.table("galeria_fotos").select("*")
        if cadastrado_por:
            query = query.eq("cadastrado_por", cadastrado_por)
        banco_response = query.order("created_at", desc=True).execute()

        return {
            "status": "sucesso",
            "quantidade": len(banco_response.data),
            "fotos": banco_response.data
        }
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar imagens: {str(e)}")
    
@app.post("/api/galeria")
async def subir_foto(
    legenda: str = Form(None),
    foto: UploadFile = File(...),
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):
     
    try:
        foto_original_bytes = await foto.read()
        tamanho_original = len(foto_original_bytes) / 1024

        # aplicar compressao
        foto_comprimida_bytes = compress_image(foto_original_bytes)
        tamanho_final = len(foto_comprimida_bytes) / 1024
        extensao = "jpg"
        nome_arquivo = f"{uuid.uuid4()}.{extensao}"

        storage_response = supabase.storage.from_("fotos-publicas").upload(
            path=nome_arquivo,
            file=foto_comprimida_bytes,
            file_options={"content-type": "image/jpeg"}
        )

        url_foto = supabase.storage.from_("fotos-publicas").get_public_url(nome_arquivo)
        dados_insercao = {
            "url_foto": url_foto,
            "legenda": legenda,
            "cadastrado_por": x_usuario_id
        }

        banco_response = supabase.table("galeria_fotos").insert(dados_insercao).execute()

        return {
            "mensagem": "Foto adicionada",
            "dados": banco_response.data[0],
            "performance_imagem": {
                "nome_arquivo": foto.filename,
                "tamanho_original_kb": round(tamanho_original, 2),
                "tamanho_comprimido_kb": round(tamanho_final, 2),
                "reducao_percentual": f"{round((1 - (tamanho_final/tamanho_original))*100, 2)}%"
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")
    
@app.get("/api/galeria")
async def listar_fotos_por_usuario(
        x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
):
     
    try: 
        query = supabase.table("galeria_fotos").select("*").eq("cadastrado_por", x_usuario_id)
        banco_response = query.order("created_at", desc=True).execute()

        return {
            "status": "sucesso",
            "quantidade": len(banco_response.data),
            "fotos": banco_response.data
        }
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar imagens: {str(e)}")
    
@app.post("/api/auth/login")
async def login(dados: LoginSchema):
    try:
        client_login = novo_client_autenticacao()
        resposta_auth = client_login.auth.sign_in_with_password({
            "email": dados.email,
            "password": dados.password
        })

        user_id = resposta_auth.user.id
        perfil = supabase.table("perfis").select("role").eq("id", user_id).execute()

        role = "user" # Valor padrão de segurança
        if perfil.data:
            role = perfil.data[0]["role"]

        return {
            "status": "sucesso",
            "mensagem": "Login efetuado com sucesso!",
            "dados_usuario": {
                "id": user_id,
                "email": resposta_auth.user.email,
                "role": role
            },
            "session": {
                "access_token": resposta_auth.session.access_token,
                "refresh_token": resposta_auth.session.refresh_token,
                "expires_in": resposta_auth.session.expires_in
            }
        }

    except Exception as e:
        raise HTTPException(
            status_code=401, 
            detail=f"Falha na autenticação: E-mail ou senha incorretos."
        )
    
@app.get("/api/{usuario_id}/email")
async def buscar_email_usuario(    
    usuario_id: str,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):
    try:
        resposta = supabase.auth.admin.get_user_by_id(usuario_id)
        return {"email": resposta.user.email}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar usuário: {str(e)}")

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}