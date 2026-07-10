from unittest.mock import MagicMock

import app.main as main_module
from tests.helpers import configurar_tabela, resultado


def test_listar_arvores_sucesso(client, fake_supabase):
    dados = [
        {"id": 1, "especie": "Ypê Amarelo", "nome_crianca": "Ely", "escola": "EE X"},
        {"id": 2, "especie": "Ypê Roxo", "nome_crianca": "Cesinha", "escola": "EE Y"},
    ]
    configurar_tabela(fake_supabase, "arvores", dados)

    res = client.get("/api/arvores")

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["quantidade"] == 2
    assert body["arvores"] == dados


def test_listar_arvores_filtra_por_cadastrado_por(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores", params={"cadastrado_por": "user-123"})

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.eq.assert_called_once_with("cadastrado_por", "user-123")


def test_listar_arvores_sem_filtro_nao_chama_eq(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores")

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.eq.assert_not_called()


def test_listar_arvores_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("arvores")
    tabela.execute.side_effect = Exception("conexão recusada")

    res = client.get("/api/arvores")

    assert res.status_code == 500
    assert "Erro ao buscar árvores" in res.json()["detail"]


def test_buscar_arvore_existente(client, fake_supabase):
    dados = [{"id": 1, "especie": "Ypê Amarelo", "nome_crianca": "Ely", "escola": "EE X"}]
    configurar_tabela(fake_supabase, "arvores", dados)

    res = client.get("/api/arvore/1")

    assert res.status_code == 200
    assert res.json()["arvore"] == dados


def test_buscar_arvore_inexistente_retorna_lista_vazia(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvore/999")

    assert res.status_code == 200
    assert res.json()["arvore"] == []


def test_buscar_arvore_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("arvores")
    tabela.execute.side_effect = Exception("timeout")

    res = client.get("/api/arvore/1")

    assert res.status_code == 500
    assert "Erro ao buscar árvore" in res.json()["detail"]


def test_cadastrar_arvore_sucesso(client, fake_supabase, foto_teste):
    configurar_tabela(fake_supabase, "arvores", [{"id": 10, "especie": "Ypê"}])

    res = client.post(
        "/api/arvores",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely Jr.",
            "escola": "Escola Estadual Milton Pinheiro",
            "comunidade": "Comunidade da Aly",
        },
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 10
    assert body["dados_arvore"]["nome_crianca"] == "Ely Jr."
    assert "reducao_percentual" in body["performance_imagem"]

    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["cadastrado_por"] == "user-abc"
    assert payload_inserido["especie"] == "Ypê Amarelo"
    assert payload_inserido["url_foto_inicial"].startswith("https://")


def test_cadastrar_arvore_sem_usuario_grava_cadastrado_por_nulo(
    client, fake_supabase, foto_teste
):
    configurar_tabela(fake_supabase, "arvores", [{"id": 11}])

    res = client.post(
        "/api/arvores",
        data={
            "especie": "Ipê Branco",
            "nome_crianca": "Maria",
            "escola": "EE Z",
        },
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["cadastrado_por"] is None


def test_cadastrar_arvore_gera_e_salva_o_qrcode(client, fake_supabase, foto_teste, monkeypatch):
    monkeypatch.setenv("FRONTEND_URL", "https://florescer.example")

    # get_public_url é a mesma mock pra qualquer bucket (fotos-arvores e
    # qrcodes) — usamos o valor já fixado por ela no conftest, em vez de um
    # texto novo, pra não descolar do que a rota realmente vai gravar.
    url_publica_fake = fake_supabase.storage.get_public_url.return_value
    configurar_tabela(fake_supabase, "arvores", [{"id": 20, "url_qrcode": url_publica_fake}])

    qrcode_mock = MagicMock(return_value=b"conteudo-fake-do-qrcode")
    monkeypatch.setattr(main_module, "generate_qrcode", qrcode_mock)

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["url_qrcode"] == url_publica_fake
    assert body["qrcode"]["url"] == url_publica_fake

    # o conteúdo do QR precisa ser a URL da página da árvore no FRONTEND,
    # não a rota da API (regressão: já foi `/api/arvore/{id}` por engano).
    qrcode_mock.assert_called_once_with("https://florescer.example/arvore/20")

    payload_upload = fake_supabase.storage.upload.call_args.kwargs
    assert payload_upload["file"] == b"conteudo-fake-do-qrcode"

    payload_update = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_update == {"url_qrcode": url_publica_fake}


def test_cadastrar_arvore_com_falha_no_upload_do_qrcode_nao_derruba_o_cadastro(
    client, fake_supabase, foto_teste, monkeypatch
):
    """O upload do QR Code é só um passo extra depois que a árvore já foi
    inserida com sucesso — se ele falhar (bucket fora do ar, etc.), o
    cadastro não deve virar erro 500; só fica sem QR Code."""
    monkeypatch.setenv("FRONTEND_URL", "https://florescer.example")
    configurar_tabela(fake_supabase, "arvores", [{"id": 21, "especie": "Ypê"}])

    storage_fotos = MagicMock()
    storage_fotos.get_public_url.return_value = "https://fake.supabase.co/foto.jpg"
    storage_qrcodes = MagicMock()
    storage_qrcodes.upload.side_effect = Exception("bucket qrcodes indisponível")

    def resolver_bucket(nome_bucket):
        return storage_qrcodes if nome_bucket == "qrcodes" else storage_fotos

    fake_supabase.storage.from_.side_effect = resolver_bucket

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 21
    assert body["qrcode"]["url"] == ""
    fake_supabase.table("arvores").update.assert_not_called()


def test_cadastrar_arvore_com_falha_na_geracao_do_qrcode_nao_derruba_o_cadastro(
    client, fake_supabase, foto_teste, monkeypatch
):
    """Mesma ideia do teste anterior, mas a falha é na própria geração do QR
    (generate_qrcode), não no upload — cobre os dois pontos onde o QR Code
    pode dar errado."""
    monkeypatch.setenv("FRONTEND_URL", "https://florescer.example")
    configurar_tabela(fake_supabase, "arvores", [{"id": 22, "especie": "Ypê"}])
    monkeypatch.setattr(
        main_module, "generate_qrcode", MagicMock(side_effect=Exception("falhou ao gerar"))
    )

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 22
    assert body["qrcode"]["url"] == ""


def test_cadastrar_arvore_falha_no_upload_retorna_500(client, fake_supabase, foto_teste):
    fake_supabase.storage.upload.side_effect = Exception("bucket indisponível")

    res = client.post(
        "/api/arvores",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely",
            "escola": "EE X",
        },
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 500
    assert "Erro interno no servidor" in res.json()["detail"]


def test_cadastrar_arvore_sem_foto_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
    )

    assert res.status_code == 422


def test_historico_get_sucesso(client, fake_supabase):
    dados = [{"id": 1, "arvore_id": 1, "url_foto": "https://x", "comentario": "cresceu"}]
    configurar_tabela(fake_supabase, "historico_arvore", dados)

    res = client.get("/api/arvore/1/historico")

    assert res.status_code == 200
    assert res.json()["historico"] == dados


def test_historico_get_erro_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("historico_arvore")
    tabela.execute.side_effect = Exception("falhou")

    res = client.get("/api/arvore/1/historico")

    assert res.status_code == 500
    assert "Erro ao buscar histórico" in res.json()["detail"]


def test_historico_post_sucesso(client, fake_supabase, foto_teste):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 5, "arvore_id": 1, "comentario": "40cm"}],
    )

    res = client.post(
        "/api/arvore/1/historico",
        data={"comentario": "A muda já está com 40cm"},
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 5

    payload_inserido = fake_supabase.table("historico_arvore").insert.call_args.args[0]
    assert payload_inserido["arvore_id"] == 1
    assert payload_inserido["comentario"] == "A muda já está com 40cm"


def test_historico_post_sem_usuario_logado_retorna_422(client, fake_supabase, foto_teste):
    res = client.post(
        "/api/arvore/1/historico",
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 422


def test_historico_post_erro_interno_retorna_500(client, fake_supabase, foto_teste):
    fake_supabase.storage.upload.side_effect = Exception("bucket indisponível")

    res = client.post(
        "/api/arvore/1/historico",
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500
    assert "Erro ao adicionar foto" in res.json()["detail"]
