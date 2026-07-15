import uuid
import os
from datetime import date, datetime
from typing import List
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from app.utils.image_helper import compress_image
from app.utils.qrcode_helper import generate_qrcode
from app.utils.key import random_key
from app.database import supabase, novo_client_autenticacao
from app.schemas.users import NovoUsuarioSchema, LoginSchema, VinculoPessoaSchema, EditarVinculosUsuarioSchema, EditarVinculoPessoaSchema
from app.schemas.blog import PostSchema, EditarPostSchema

app = FastAPI(
    title="Florescer do Amanhã API",
    description="Backend para monitoramento do plantio de árvores",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL"), "http://localhost:5173"],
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
    foto: UploadFile = File(None),
    x_usuario_id: str = Header(None, description="ID do usuário logado que está cadastrando a árvore"),
    nome_cientifico: str = Form(None),
    turma: str = Form(None),
    local_destino: str = Form(None),
    data_semeadura: date = Form(None),
    data_plantio: date = Form(None),
    latitude: float = Form(None),
    longitude: float = Form(None),
    id_monitor: int = Form(None),
    id_responsavel_legal: int = Form(None),
):

    BASE_URL = os.getenv("FRONTEND_URL")
    try:
        url_foto = None
        nome_arquivo_foto = None
        tamanho_original = None
        tamanho_final = None
        reducao_percentual = None
        extensao = "jpg"
        if foto is not None:
            foto_original_bytes = await foto.read()
            tamanho_original = len(foto_original_bytes) / 1024

            # aplicar compressao
            foto_comprimida_bytes = compress_image(foto_original_bytes)
            tamanho_final = len(foto_comprimida_bytes) / 1024
            nome_arquivo = f"{uuid.uuid4()}.{extensao}"

            nome_arquivo_foto = foto.filename
            tamanho_original = round(tamanho_original, 2)
            tamanho_final = round(tamanho_final, 2)
            reducao_percentual = f"{round((1 - (tamanho_final/tamanho_original))*100, 2)}%"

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
            "cadastrado_por": x_usuario_id,
            "nome_cientifico": nome_cientifico,
            "turma": turma,
            "local_destino": local_destino,
            "data_semeadura": data_semeadura.isoformat() if data_semeadura else None,
            "data_plantio": data_plantio.isoformat() if data_plantio else None,
            "latitude": latitude,
            "longitude": longitude,
            "id_monitor": id_monitor,
            "id_responsavel_legal": id_responsavel_legal,
            "url_ultima_foto": url_foto
        }

        banco_response = supabase.table("arvores").insert(dados_insercao).execute()

        arvore_id = banco_response.data[0]["id"]
        full_url = f"{BASE_URL}/arvore/{arvore_id}"

        nome_arquivo_qr = ""
        url_qr = ""
        try:
            qr_bytes = generate_qrcode(full_url)
            nome_arquivo_qr = f"{arvore_id}_qrcode_{uuid.uuid4()}.{extensao}"
            storage_response = supabase.storage.from_("qrcodes").upload(
                path=nome_arquivo_qr,
                file=qr_bytes,
                file_options={"content-type": "image/jpeg"}
            )

            url_qr = supabase.storage.from_("qrcodes").get_public_url(nome_arquivo_qr)

            url_qr_insercao = {
                "url_qrcode": url_qr
            }

            banco_response = supabase.table("arvores").update(url_qr_insercao).eq("id", arvore_id).execute()
        except Exception as e:
            print(f"Erro ao gerar QRCode: {e}")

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
                "nome_arquivo": nome_arquivo_foto,
                "tamanho_original_kb": tamanho_original,
                "tamanho_comprimido_kb": tamanho_final,
                "reducao_percentual": reducao_percentual
            },
            "qrcode": {
                "nome_arquivo": nome_arquivo_qr,
                "url": url_qr
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")

@app.post("/api/arvore/{arvore_id}/editar")
async def editar_arvore(
    arvore_id: int,
    x_usuario_id: str = Header(..., description="ID do usuário logado que está cadastrando a árvore"),
    especie: str = Form(...),
    nome_crianca: str = Form(...),
    escola: str = Form(...),
    comunidade: str = Form(None),
    foto: UploadFile = File(None),
    nome_cientifico: str = Form(None),
    turma: str = Form(None),
    local_destino: str = Form(None),
    data_semeadura: date = Form(None),
    data_plantio: date = Form(None),
    latitude: float = Form(None),
    longitude: float = Form(None),
    id_monitor: int = Form(None),
    id_responsavel_legal: int = Form(None),
    status_viva: bool = Form(...)
):
    try:
        banco_response = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
        if not banco_response.data:
            raise HTTPException(status_code=404, detail=f"Árvore {arvore_id} não encontrada.")
        url_foto = banco_response.data[0]["url_foto_inicial"]
        
        cadastrado_por = banco_response.data[0]["cadastrado_por"]
        papel = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        admin_flag = False
        if papel.data:
            admin_flag = (papel.data[0]["role"] == "admin")
        if (x_usuario_id != cadastrado_por) and not admin_flag:
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores ou o usuário que cadastrou essa árvore podem editá-la"
            )
        
        # bloco da foto inicial
        if foto is not None:
            foto_original_bytes = await foto.read()

            # aplicar compressao
            foto_comprimida_bytes = compress_image(foto_original_bytes)
            extensao = "jpg"
            nome_arquivo = f"{uuid.uuid4()}.{extensao}"

            storage_response = supabase.storage.from_("fotos-arvores").upload(
                path=nome_arquivo,
                file=foto_comprimida_bytes,
                file_options={"content-type": "image/jpeg"}
            )

            url_foto = supabase.storage.from_("fotos-arvores").get_public_url(nome_arquivo)


        dados_edicao = {
            "especie": especie,
            "nome_crianca": nome_crianca,
            "escola": escola,
            "comunidade": comunidade,
            "url_foto_inicial": url_foto,
            "nome_cientifico": nome_cientifico,
            "turma": turma,
            "local_destino": local_destino,
            "data_semeadura": data_semeadura.isoformat() if data_semeadura else None,
            "data_plantio": data_plantio.isoformat() if data_plantio else None,
            "latitude": latitude,
            "longitude": longitude,
            "id_monitor": id_monitor,
            "id_responsavel_legal": id_responsavel_legal,
            "status_viva": status_viva
        }

        if foto is not None:
            dados_edicao.update({"url_ultima_foto": url_foto})

        banco_response = (
            supabase.table("arvores")
            .update(dados_edicao).eq("id", arvore_id)
            .execute()
        )

        if not banco_response.data:
            raise HTTPException(status_code=500, detail=f"Erro interno no servidor.")

        return {"mensagem": f"Edição da árvore {arvore_id} realizada", "dados_novos": banco_response.data}

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")

@app.post("/api/arvore/{arvore_id}/apagar")
async def apagar_arvore(
    arvore_id: int,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")):
    try:
        checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(status_code=403, detail="Acesso negado: Apenas administradores podem apagar árvores.")
        banco_response = (
            supabase.table("arvores")
            .delete().eq("id", arvore_id)
            .execute()
        )
        return {"status": f"Árvore {arvore_id} apagada"}
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao apagar árvore: {str(e)}")

@app.post("/api/admin/confirmar-consentimento/{arvore_id}")
async def confirmar_consentimento(
    arvore_id: int,
    x_usuario_id: str = Header(..., description="ID do usuário logado que está cadastrando a árvore")
):
    try:
        banco_response = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
        if not banco_response.data:
            raise HTTPException(status_code=404, detail=f"Árvore {arvore_id} não encontrada.")

        papel = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        admin_flag = False
        if papel.data:
            admin_flag = (papel.data[0]["role"] == "admin")
        
        if not admin_flag:
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Ação permitia apenas para administradores"
            )

        dados_edicao = {
            "consentimento_imagem": True,
            "data_consentimento": date.today().isoformat()
        }

        banco_response = (
            supabase.table("arvores")
            .update(dados_edicao).eq("id", arvore_id)
            .execute()
        )

        if not banco_response.data:
            raise HTTPException(status_code=500, detail=f"Erro interno no servidor.")

        return {"mensagem": f"Consentimento realizado", "dados_novos": banco_response.data}

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")

@app.get("/api/admin/listar-consentimento")
async def buscar_consentimento(
    todos: bool,
    x_usuario_id: str = Header(..., description="ID do usuário logado que está cadastrando a árvore")
):
    try:
        papel = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        admin_flag = False
        if papel.data:
            admin_flag = (papel.data[0]["role"] == "admin")
        
        if not admin_flag:
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Ação permitia apenas para administradores"
            )

        banco_response = None
        if todos:
            banco_response = supabase.table("arvores").select("*").execute()
        else:
            banco_response = supabase.table("arvores").select("*").filter("consentimento_imagem", "not.is", "true").execute()

        return {"mensagem": f"Sucesso", "dados": banco_response.data}

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")


@app.get("/api/arvores")
async def listar_arvores(
    cadastrado_por: str = None,
    sem_monitor: bool = None,
    sem_responsavel: bool = None,
    id_monitor: int = None,
    id_responsavel_legal: int = None):
    try:
        query = supabase.table("arvores").select("*")
        if cadastrado_por:
            query = query.eq("cadastrado_por", cadastrado_por)
        if sem_monitor:
            query = query.filter("id_monitor", "is", "null")
        if sem_responsavel:
            query = query.filter("id_responsavel_legal", "is", "null")
        if id_monitor is not None:
            query = query.eq("id_monitor", id_monitor)
        if id_responsavel_legal is not None:
            query = query.eq("id_responsavel_legal", id_responsavel_legal)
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
async def adicionar_historico(
    arvore_id: int,
    etapa: str = Form(...),
    comentario: str = Form(None),
    foto: UploadFile = File(None),
    x_usuario_id: str = Header(..., description="ID do usuário logado que está adicionando a foto"),
    altura: float = Form(None),
    data_evento: date = Form(None),
    status_viva: bool = Form(...)
):
    try:
        url_foto = None
        if foto is not None:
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
            "comentario": comentario,
            "altura_cm": altura,
            "registrado_por": x_usuario_id,
            "etapa": etapa,
            "data_evento": data_evento.isoformat() if data_evento else None
        }

        banco_response = supabase.table("historico_arvore").insert(dados_insercao).execute()

        dados_edicao = {
            "status_viva": status_viva
        }
        if url_foto is not None:
            dados_edicao.update({"url_ultima_foto": url_foto})

        banco_response_st_update = supabase.table("arvores").update(dados_edicao).eq("id", arvore_id).execute()

        return {
            "mensagem": "Dados de acompanhamento adicionados",
            "dados_historico": banco_response.data[0],
            "dados_arvore": banco_response_st_update.data[0]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao adicionar dados de acompanhamento: {str(e)}")

@app.post("/api/historico/{historico_id}/editar")
async def editar_historico(
    historico_id: int,
    etapa: str = Form(...),
    comentario: str = Form(None),
    foto: UploadFile = File(None),
    x_usuario_id: str = Header(..., description="ID do usuário logado que está adicionando a foto"),
    altura: float = Form(None),
    data_evento: date = Form(None),
    status_viva: bool = Form(...)
):
    try:
        banco_response = supabase.table("historico_arvore").select("*").eq("id", historico_id).execute()
        if not banco_response.data:
            raise HTTPException(status_code=404, detail=f"Histórico {historico_id} não encontrado.")
        url_foto = banco_response.data[0]["url_foto"]
        arvore_id = banco_response.data[0]["arvore_id"]
        banco_response_arv = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
        if not banco_response_arv.data:
            raise HTTPException(status_code=404, detail=f"Impossível buscar url da foto de arvore {arvore_id}.")
        
        url_ultima_foto = banco_response_arv.data[0]["url_ultima_foto"]

        ultima_foto = (url_ultima_foto == url_foto) if url_ultima_foto is not None else True
        registrado_por = banco_response.data[0]["registrado_por"]
        papel = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        admin_flag = False
        if papel.data:
            admin_flag = (papel.data[0]["role"] == "admin")
        if (x_usuario_id != registrado_por) and not admin_flag:
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores ou o usuário que cadastrou essa marco podem editá-lo"
            )

        if foto is not None:
            foto_original_bytes = await foto.read()
            foto_comprimida_bytes = compress_image(foto_original_bytes)
            nome_arquivo = f"{uuid.uuid4()}.jpg"

            supabase.storage.from_("fotos-arvores").upload(
                path=nome_arquivo,
                file=foto_comprimida_bytes,
                file_options={"content-type": "image/jpeg"}
            )

            url_foto = supabase.storage.from_("fotos-arvores").get_public_url(nome_arquivo)
        
        dados_edicao = {
            "comentario": comentario,
            "altura_cm": altura,
            "etapa": etapa
        }
        dados_edicao_arv = {
            "status_viva": status_viva
        }
        if foto is not None:
            dados_edicao.update({"url_foto": url_foto})
            if ultima_foto:
                dados_edicao_arv.update({"url_ultima_foto": url_foto})
        
        if data_evento is not None:
            dados_edicao.update({"data_evento": data_evento.isoformat()})


        banco_response_arv = supabase.table("arvores").update(dados_edicao_arv).eq("id", arvore_id).execute()        
        banco_response = supabase.table("historico_arvore").update(dados_edicao).eq("id", historico_id).execute()

        return {
            "mensagem": "Dados de acompanhamento editados",
            "dados": banco_response.data[0]
        }
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao adicionar dados de acompanhamento: {str(e)}")

@app.post("/api/historico/{historico_id}/apagar")
async def apagar_historico(
    historico_id: int,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")):
    try:
        banco_response_info_existente = supabase.table("historico_arvore").select("*").eq("id", historico_id).execute()
        if not banco_response_info_existente.data:
            raise HTTPException(status_code=404, detail=f"Histórico {historico_id} não encontrado.")
        arvore_id = banco_response_info_existente.data[0]["arvore_id"]
        banco_response_arv = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
        if not banco_response_arv.data:
            raise HTTPException(status_code=404, detail=f"Impossível buscar info da árvore {arvore_id}.")
        registrado_por = banco_response_info_existente.data[0]["registrado_por"]
        papel = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        admin_flag = False
        if papel.data:
            admin_flag = (papel.data[0]["role"] == "admin")
        if (x_usuario_id != registrado_por) and not admin_flag:
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores ou o usuário que cadastrou essa marco podem apagá-lo"
            )
        banco_response = (
            supabase.table("historico_arvore")
            .delete().eq("id", historico_id)
            .execute()
        )
        url_historico = banco_response_info_existente.data[0]["url_foto"]
        url_ultima_foto = banco_response_arv.data[0]["url_ultima_foto"]
        url_foto_inicial = banco_response_arv.data[0]["url_foto_inicial"]
        if url_historico == url_ultima_foto:
            banco_response_ult_foto = supabase.table("historico_arvore").select("*").eq("arvore_id", arvore_id).filter("url_foto", "not.is", "null").order("data_atualizacao", desc=True).execute()
            if banco_response_ult_foto.data:
                url_nova_ultima_foto = banco_response_ult_foto.data[0]["url_foto"]
            else:
                url_nova_ultima_foto = url_foto_inicial
            banco_response_up_arv = supabase.table("arvores").update({"url_ultima_foto": url_nova_ultima_foto}).eq("id", arvore_id).execute()

        return {"status": f"Marco {historico_id} apagado"}
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao apagar marco: {str(e)}")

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
            "email_confirm": True,
            "user_metadata": {
                "nome": dados.nome,
                "sobrenome": dados.sobrenome,
            }
        })

        novo_id = resposta_auth.user.id

        if dados.role == "admin":
            supabase_admin.table("perfis").update({"role": "admin"}).eq("id", resposta_auth.user.id).execute()
        
        avisos = []

        if dados.monitor is not None:
            try:
                if dados.monitor.associar_existente_id is not None:
                    existente = supabase_admin.table("monitores").select("*").eq("id", dados.monitor.associar_existente_id).execute()
                    if not existente.data:
                        avisos.append(f"Monitor {dados.monitor.associar_existente_id} não encontrado, vínculo não realizado.")
                    elif existente.data[0]["user_id"] is not None:
                        avisos.append(f"Monitor {dados.monitor.associar_existente_id} já tem um usuário vinculado, vínculo não realizado.")
                    else:
                        supabase_admin.table("monitores").update({"user_id": novo_id}).eq("id", dados.monitor.associar_existente_id).execute()
                else:
                    monitor_resposta = supabase_admin.table("monitores").insert({
                        "nome": dados.nome,
                        "cod_identificacao": dados.monitor.cod_identificacao,
                        "user_id": novo_id,
                    }).execute()
                    monitor_id = monitor_resposta.data[0]["id"]
                    if dados.monitor.arvore_ids:
                        for arvore_id in dados.monitor.arvore_ids:
                            supabase_admin.table("arvores").update({"id_monitor": monitor_id}).eq("id", arvore_id).execute()
            except Exception as e:
                avisos.append(f"Erro ao vincular monitor: {str(e)}")                    

        if dados.responsavel is not None:
            try:
                if dados.responsavel.associar_existente_id is not None:
                    existente = supabase_admin.table("responsaveis").select("*").eq("id", dados.responsavel.associar_existente_id).execute()
                    if not existente.data:
                        avisos.append(f"Responsável {dados.responsavel.associar_existente_id} não encontrado, vínculo não realizado.")
                    elif existente.data[0]["user_id"] is not None:
                        avisos.append(f"Responsável {dados.responsavel.associar_existente_id} já tem um usuário vinculado, vínculo não realizado.")
                    else:
                        supabase_admin.table("responsaveis").update({"user_id": novo_id}).eq("id", dados.responsavel.associar_existente_id).execute()
                else:
                    responsavel_resposta = supabase_admin.table("responsaveis").insert({
                        "nome": dados.nome,
                        "cod_identificacao": dados.responsavel.cod_identificacao,
                        "user_id": novo_id,
                    }).execute()
                    responsavel_id = responsavel_resposta.data[0]["id"]
                    if dados.responsavel.arvore_ids:
                        for arvore_id in dados.responsavel.arvore_ids:
                            supabase_admin.table("arvores").update({"id_responsavel_legal": responsavel_id}).eq("id", arvore_id).execute()
            except Exception as e:
                avisos.append(f"Erro ao vincular responsável: {str(e)}")

        return {
            "mensagem": f"Usuário {dados.email} cadastrado com sucesso!",
            "id": novo_id,
            "avisos": avisos,
        }

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao criar usuário: {str(e)}")

@app.get("/api/admin/usuarios")
async def listar_usuarios(
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):

    supabase_admin = supabase
    try:
        checa_perfil = supabase_admin.table("perfis").select("role").eq("id", x_usuario_id).execute()

        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores podem ver os usuários."
            )
        banco_response = supabase.auth.admin.list_users()
        return {"status": "sucesso",
                "dados": banco_response}
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao listar usuários: {str(e)}")

@app.post("/api/admin/usuarios/{usuario_id}/vinculos")
async def vincular_usuario(
    dados: EditarVinculosUsuarioSchema,
    usuario_id: str,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):
    try:
        checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()

        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores podem fazer isso."

            )
        avisos = []
        if dados.monitor is not None:
            existente = supabase.table("monitores").select("*").eq("user_id", usuario_id).execute()
            if existente.data:
                supabase.table("monitores").update({"nome": dados.monitor.nome, "cod_identificacao": dados.monitor.cod_identificacao}).eq("user_id", usuario_id).execute()
                arvores_response = supabase.table("arvores").select("id").eq("id_monitor", existente.data[0]["id"]).execute()
                nova_arvores_lista = dados.monitor.arvore_ids or []
                ids_atuais = {linha["id"] for linha in arvores_response.data}
                for arvore_id in arvores_response.data:
                    if arvore_id["id"] not in nova_arvores_lista:
                        supabase.table("arvores").update({"id_monitor": None}).eq("id", arvore_id["id"]).execute()
                for arvore_id in nova_arvores_lista:
                    if arvore_id not in ids_atuais:
                        ver_id = supabase.table("arvores").select("id_monitor").eq("id", arvore_id).execute()
                        if ver_id.data[0]["id_monitor"] is None:
                            supabase.table("arvores").update({"id_monitor": existente.data[0]["id"]}).eq("id", arvore_id).execute()
                        else:
                            avisos.append("Árvore não foi vinculada pois já possui monitor.")
            else:
                try:
                    if dados.monitor.associar_existente_id is not None:
                        existente = supabase.table("monitores").select("*").eq("id", dados.monitor.associar_existente_id).execute()
                        if not existente.data:
                            avisos.append(f"Monitor {dados.monitor.associar_existente_id} não encontrado, vínculo não realizado.")
                        elif existente.data[0]["user_id"] is not None:
                            avisos.append(f"Monitor {dados.monitor.associar_existente_id} já tem um usuário vinculado, vínculo não realizado.")
                        else:
                            supabase.table("monitores").update({"user_id": usuario_id}).eq("id", dados.monitor.associar_existente_id).execute()
                    else:
                        monitor_resposta = supabase.table("monitores").insert({
                            "nome": dados.monitor.nome,
                            "cod_identificacao": dados.monitor.cod_identificacao,
                            "user_id": usuario_id,
                        }).execute()
                        monitor_id = monitor_resposta.data[0]["id"]
                        if dados.monitor.arvore_ids:
                            for arvore_id in dados.monitor.arvore_ids:
                                supabase.table("arvores").update({"id_monitor": monitor_id}).eq("id", arvore_id).execute()
                except Exception as e:
                    avisos.append(f"Erro ao vincular monitor: {str(e)}")
        
        if dados.responsavel is not None:
            existente = supabase.table("responsaveis").select("*").eq("user_id", usuario_id).execute()
            if existente.data:
                supabase.table("responsaveis").update({"nome": dados.responsavel.nome, "cod_identificacao": dados.responsavel.cod_identificacao}).eq("user_id", usuario_id).execute()
                arvores_response = supabase.table("arvores").select("id").eq("id_responsavel_legal", existente.data[0]["id"]).execute()
                nova_arvores_lista = dados.responsavel.arvore_ids or []
                ids_atuais = {linha["id"] for linha in arvores_response.data}
                for arvore_id in arvores_response.data:
                    if arvore_id["id"] not in nova_arvores_lista:
                        supabase.table("arvores").update({"id_responsavel_legal": None}).eq("id", arvore_id["id"]).execute()
                for arvore_id in nova_arvores_lista:
                    if arvore_id not in ids_atuais:
                        ver_id = supabase.table("arvores").select("id_responsavel_legal").eq("id", arvore_id).execute()
                        if ver_id.data[0]["id_responsavel_legal"] is None:
                            supabase.table("arvores").update({"id_responsavel_legal": existente.data[0]["id"]}).eq("id", arvore_id).execute()
                        else:
                            avisos.append("Árvore não foi vinculada pois já possui responsável.")
            else:
                try:
                    if dados.responsavel.associar_existente_id is not None:
                        existente = supabase.table("responsaveis").select("*").eq("id", dados.responsavel.associar_existente_id).execute()
                        if not existente.data:
                            avisos.append(f"Responsavel {dados.responsavel.associar_existente_id} não encontrado, vínculo não realizado.")
                        elif existente.data[0]["user_id"] is not None:
                            avisos.append(f"Responsavel {dados.responsavel.associar_existente_id} já tem um usuário vinculado, vínculo não realizado.")
                        else:
                            supabase.table("responsaveis").update({"user_id": usuario_id}).eq("id", dados.responsavel.associar_existente_id).execute()
                    else:
                        responsavel_resposta = supabase.table("responsaveis").insert({
                            "nome": dados.responsavel.nome,
                            "cod_identificacao": dados.responsavel.cod_identificacao,
                            "user_id": usuario_id,
                        }).execute()
                        responsavel_id = responsavel_resposta.data[0]["id"]
                        if dados.responsavel.arvore_ids:
                            for arvore_id in dados.responsavel.arvore_ids:
                                supabase.table("arvores").update({"id_responsavel_legal": responsavel_id}).eq("id", arvore_id).execute()
                except Exception as e:
                    avisos.append(f"Erro ao vincular responsavel: {str(e)}")

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao editar vínculo de usuário: {str(e)}")
    
    return {"status": "sucesso",
            "avisos": avisos}


@app.get("/api/monitores")
async def listar_monitores(
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
    disponivel: bool = None
):
    try:
        banco_response = None
        if disponivel:
            checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()

            if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
                raise HTTPException(
                    status_code=403,
                    detail="Acesso negado: Apenas administradores podem fazer isso."
                )
            banco_response = supabase.table("monitores").select("*").filter("user_id", "is", "null").execute()
        else:
            banco_response = supabase.table("monitores").select("*").execute()
        
        return {"status": "sucesso",
                "dados": banco_response.data}
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar monitores: {str(e)}")
    
@app.post("/api/monitores")
async def cadastrar_monitor(
    nome: str = Form(...),
    cod_identificacao: str = Form(None),
    arvore_id: int = Form(None),
):

    try:
        if arvore_id is not None:
            arvores_resposta = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
            if not arvores_resposta.data:
                raise HTTPException(
                    status_code=404,
                    detail=f"Árvore {arvore_id} não encontrada."
                )
            
        dados_insercao = {
            "nome": nome,
            "cod_identificacao": cod_identificacao
        }

        banco_response = supabase.table("monitores").insert(dados_insercao).execute()

        if arvore_id is not None:
            dados_edicao = {
                "id_monitor": banco_response.data[0]["id"]
            }
            arvore_response = (
                supabase.table("arvores")
                .update(dados_edicao).eq("id", arvore_id)
                .execute()
            )

        return {
            "status": "sucesso",
            "mensagem": "Monitor adicionado ao banco",
            "dados": banco_response.data[0]
        }
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")


@app.get("/api/responsaveis")
async def listar_responsaveis(
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
    disponivel: bool = None,
    sem_token: bool = None
):
    try:
        banco_response = None
        if disponivel:
            checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
            if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
                raise HTTPException(
                    status_code=403,
                    detail="Acesso negado: Apenas administradores podem fazer isso."
                )
            banco_response = supabase.table("responsaveis").select("*").filter("user_id", "is", "null").execute()
        elif sem_token:
            checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
            if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
                raise HTTPException(
                    status_code=403,
                    detail="Acesso negado: Apenas administradores podem fazer isso."
                )
            banco_response = supabase.table("responsaveis").select("*").filter("id_token", "is", "null").execute()
        else:
            banco_response = supabase.table("responsaveis").select("*").execute()
        
        return {"status": "sucesso",
                "dados": banco_response.data}
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar responsáveis: {str(e)}")
    
@app.post("/api/responsaveis")
async def cadastrar_responsavel(
    nome: str = Form(...),
    cod_identificacao: str = Form(None),
    arvore_id: int = Form(None),
):

    try:
        if arvore_id is not None:
            arvores_resposta = supabase.table("arvores").select("*").eq("id", arvore_id).execute()
            if not arvores_resposta.data:
                raise HTTPException(
                    status_code=404,
                    detail=f"Árvore {arvore_id} não encontrada."
                )
            
        dados_insercao = {
            "nome": nome,
            "cod_identificacao": cod_identificacao
        }

        banco_response = supabase.table("responsaveis").insert(dados_insercao).execute()

        if arvore_id is not None:
            dados_edicao = {
                "id_responsavel_legal": banco_response.data[0]["id"]
            }
            arvore_response = (
                supabase.table("arvores")
                .update(dados_edicao).eq("id", arvore_id)
                .execute()
            )

        return {
            "status": "sucesso",
            "mensagem": "Responsável adicionado ao banco",
            "dados": banco_response.data[0]
        }
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")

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
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
    arvore_ids: List[int] = Form(None),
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
        
        avisos = []
        if arvore_ids:
            for arvore_id in arvore_ids:
                dados_insercao = {
                    "id_arvore": arvore_id,
                    "id_galeria_fotos": banco_response.data[0]["id"]
                }
                try:
                    supabase.table("galeria_fotos_arvore").insert(dados_insercao).execute()
                except Exception as e:
                    avisos.append(f"Não foi possível vincular foto à arvore {arvore_id}")
        return {
            "mensagem": "Foto adicionada",
            "dados": banco_response.data[0],
            "performance_imagem": {
                "nome_arquivo": foto.filename,
                "tamanho_original_kb": round(tamanho_original, 2),
                "tamanho_comprimido_kb": round(tamanho_final, 2),
                "reducao_percentual": f"{round((1 - (tamanho_final/tamanho_original))*100, 2)}%"
            },
            "avisos": avisos
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro interno no servidor: {str(e)}")
    
@app.get("/api/galeria")
async def listar_fotos_por_usuario(
        x_usuario_id: str = Header(None, description="ID do usuário que está fazendo a requisição"),
        arvore_id: int = None
):
     
    try: 
        if x_usuario_id is not None:
            query = supabase.table("galeria_fotos").select("*").eq("cadastrado_por", x_usuario_id)
        elif arvore_id is not None:
            query = supabase.table("galeria_fotos_arvore").select("id_galeria_fotos").eq("id_arvore", arvore_id)
            banco_response_arv = query.execute()
            ids = [linha["id_galeria_fotos"] for linha in banco_response_arv.data]
            query = supabase.table("galeria_fotos").select("*").in_("id", ids)
        else:
            raise HTTPException(status_code=422, detail="Informe x_usuario_id ou arvore_id.")
        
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
    
@app.post("/api/auth/login/temporario")
async def login_temporario(
    token: str,
):

    try:
        token_quebrado = token.split("#")
        token_uuid = token_quebrado[0]
        chave = token_quebrado[1]
        banco_resposta = supabase.table("tokens_temporarios").select("*").eq("id_uuid", token_uuid).execute()
        if not banco_resposta.data:
            raise HTTPException(status_code=401, detail="Token inválido ou expirado.")
        
        banco_resposta_resp = supabase.table("responsaveis").select("*").eq("id_token", banco_resposta.data[0]['id']).execute()
        if not banco_resposta_resp.data:
            raise HTTPException(status_code=404, detail="Responsável não encontrado.")
        
        ver_chave = (chave == banco_resposta.data[0]["chave_verificacao"])

        if not ver_chave:
            raise HTTPException(status_code=401, detail="Acesso negado. Token inválido.")

        expira = datetime.fromisoformat(banco_resposta.data[0]["expires_at"])

        ver_validade = (datetime.now(expira.tzinfo) < expira)
        if not ver_validade:
                raise HTTPException(status_code=401, detail="Token expirado.")

        return {
            "status": "sucesso",
            "id_responsavel": banco_resposta_resp.data[0]["id"]
        }

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro inesperado no login: {str(e)}")
    
@app.get("/api/{usuario_id}/dados")
async def buscar_usuario(    
    usuario_id: str,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):
    try:
        resposta = supabase.auth.admin.get_user_by_id(usuario_id)
        metadata = resposta.user.user_metadata or {}
        return {"email": resposta.user.email,
                "nome": metadata.get("nome"),
                "sobrenome": metadata.get("sobrenome")
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar usuário: {str(e)}")
    
@app.post("/api/posts")
async def criar_post(
    dados: PostSchema,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")
):
    try:
        checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(status_code=403, detail="Acesso negado: Apenas administradores podem publicar posts.")
        
        dados_insercao = {
            "autor": x_usuario_id,
            "texto": dados.texto,
            "titulo": dados.titulo
        }

        banco_response = supabase.table("posts").insert(dados_insercao).execute()
        dados_post = banco_response.data[0]

        if dados.imagens:

            imagens_para_inserir = [{
                "post_id": banco_response.data[0]["id"],
                "img_url": url} 
                for url in dados.imagens[:2]
            ]
            banco_response = supabase.table("img_posts").insert(imagens_para_inserir).execute()


        return {"mensagem": "Post publicado", "dados": dados_post}
    
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao publicar post: {str(e)}")
    
@app.get("/api/posts")
async def listar_posts(pagina: int = 1):
    try:
        tamanho_pagina = 5
        inicio = (pagina - 1) * tamanho_pagina
        fim = inicio + tamanho_pagina - 1

        banco_response = (
            supabase.table("posts")
            .select("*", count="exact")
            .order("created_at", desc=True)
            .range(inicio, fim)
            .execute()
        )

        total = banco_response.count or 0

        return {
            "status": "sucesso",
            "posts": banco_response.data,
            "total": total,
            "pagina": pagina,
            "total_paginas": -(-total // tamanho_pagina) if total else 0
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar posts: {str(e)}")
    
@app.get("/api/posts/{post_id}/imagens")
async def listar_imagens_post(post_id: int):
    try:
        banco_response = (
            supabase.table("img_posts")
            .select("*").eq("post_id", post_id)
            .execute()
        )
        return {"status": "sucesso", "imagens": banco_response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao buscar imagens do post: {str(e)}")
    
@app.post("/api/posts/{post_id}/apagar")
async def apagar_post(
    post_id: int,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")):
    try:
        checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(status_code=403, detail="Acesso negado: Apenas administradores podem apagar posts.")
        banco_response = (
            supabase.table("posts")
            .delete().eq("id", post_id)
            .execute()
        )
        return {"status": f"Post {post_id} apagado"}
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao apagar post: {str(e)}")

@app.post("/api/posts/{post_id}/editar")
async def editar_post(
    post_id: int,
    dados: EditarPostSchema,
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição")):
    try:
        checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(status_code=403, detail="Acesso negado: Apenas administradores podem apagar posts.")
        banco_response = (
            supabase.table("posts")
            .update({"texto": dados.texto, "titulo": dados.titulo}).eq("id", post_id)
            .execute()
        )
        return {"status": f"Post {post_id} editado"}
    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao editar post: {str(e)}")
    
@app.post("/api/admin/token")
async def cadastrar_token(
    x_usuario_id: str = Header(..., description="ID do usuário que está fazendo a requisição"),
    id_responsavel: int = Form(...),
    id_arvore: int = Form(None)
):

    supabase_admin = supabase
    try:
        checa_perfil = supabase_admin.table("perfis").select("role").eq("id", x_usuario_id).execute()

        if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Acesso negado: Apenas administradores podem gerar tokens de acesso temporário."
            )
        existente = supabase_admin.table("responsaveis").select("id").eq("id", id_responsavel).execute()
        if not existente.data:
            raise HTTPException(
                status_code=404,
                detail="id do responsável inválido/não encontrado."
            )

        chave_aleatoria = random_key()
        if id_arvore:
            arvore = supabase_admin.table("arvores").select("id").eq("id", id_arvore).execute()
            if not arvore.data:
                raise HTTPException(
                    status_code=500,
                    detail="Responsavel sem árvore encontrada"
                )
        
        dados_insercao_token = {
            "chave_verificacao": chave_aleatoria,
        }


        banco_response = supabase_admin.table("tokens_temporarios").insert(dados_insercao_token).execute()

        if not banco_response.data:
            raise HTTPException(
                status_code=500,
                detail="Erro inesperado: não foi possível gerar token."
            )
        
        novo_token_id = banco_response.data[0]["id"]
        expira = datetime.fromisoformat(banco_response.data[0]["expires_at"])

        dados_insercao_responsavel = {
            "id_token": novo_token_id
        }

        banco_response_resp = supabase_admin.table("responsaveis").update(dados_insercao_responsavel).eq("id", id_responsavel).execute()

        return {
            "status": "sucesso",
            "mensagem": f"Token gerado",
            "id_responsavel": f"{banco_response_resp.data[0]['id']}",
            "token_temporario": f"{banco_response.data[0]['id_uuid']}#{chave_aleatoria}",
            "expira_em": f"{expira.day}-{expira.month}-{expira.year}-{expira.hour}:{expira.minute}",
        }

    except HTTPException as http_err:
        raise http_err
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao criar usuário: {str(e)}")

    
@app.get("/api/health")
def health_check():
    return {"status": "healthy"}