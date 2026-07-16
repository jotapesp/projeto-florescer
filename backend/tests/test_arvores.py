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


def test_listar_arvores_filtra_sem_monitor(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores", params={"sem_monitor": True})

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.filter.assert_called_once_with("id_monitor", "is", "null")


def test_listar_arvores_filtra_sem_responsavel(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores", params={"sem_responsavel": True})

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.filter.assert_called_once_with("id_responsavel_legal", "is", "null")


def test_listar_arvores_filtra_por_id_monitor(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores", params={"id_monitor": 5})

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.eq.assert_called_once_with("id_monitor", 5)


def test_listar_arvores_filtra_por_id_responsavel_legal(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores", params={"id_responsavel_legal": 8})

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.eq.assert_called_once_with("id_responsavel_legal", 8)


def test_listar_arvores_sem_filtro_nao_chama_filter(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get("/api/arvores")

    assert res.status_code == 200
    tabela = fake_supabase.table("arvores")
    tabela.filter.assert_not_called()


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

    # regressão: vírgulas sobrando faziam esses campos virarem tuplas/listas
    # em vez de valores simples (e a divisão pra calcular a redução quebrava
    # com TypeError quando havia foto).
    assert isinstance(body["performance_imagem"]["nome_arquivo"], str)
    assert body["performance_imagem"]["reducao_percentual"].endswith("%")

    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["cadastrado_por"] == "user-abc"
    assert payload_inserido["especie"] == "Ypê Amarelo"
    assert payload_inserido["url_foto_inicial"].startswith("https://")

    # url_ultima_foto começa igual a url_foto_inicial — a capa do card usa
    # esse campo desde o cadastro, sem precisar de fallback no front.
    assert payload_inserido["url_ultima_foto"] == payload_inserido["url_foto_inicial"]


def test_cadastrar_arvore_sem_foto_grava_url_ultima_foto_nula(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [{"id": 15, "url_foto_inicial": None}])

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["url_foto_inicial"] is None
    assert payload_inserido["url_ultima_foto"] is None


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


def test_cadastrar_arvore_aceita_campos_novos_opcionais(client, fake_supabase, foto_teste):
    configurar_tabela(fake_supabase, "arvores", [{"id": 12}])

    res = client.post(
        "/api/arvores",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "nome_cientifico": "Handroanthus albus",
            "turma": "Pré I A - matutino",
            "local_destino": "Praça Central",
            "data_semeadura": "2026-05-01",
            "data_plantio": "2026-09-15",
            "latitude": "-20.123456",
            "longitude": "-52.123456",
            "id_monitor": "3",
            "id_responsavel_legal": "4",
        },
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["nome_cientifico"] == "Handroanthus albus"
    assert payload_inserido["turma"] == "Pré I A - matutino"
    assert payload_inserido["local_destino"] == "Praça Central"
    # comparação direta (não via str()): pega regressão se a data virar um
    # objeto date bruto de novo, que passaria despercebido com str(x) == ...
    # (str(date(...)) também produz "2026-05-01") mas quebra a serialização
    # JSON de verdade contra o Supabase.
    assert payload_inserido["data_semeadura"] == "2026-05-01"
    assert payload_inserido["data_plantio"] == "2026-09-15"
    assert payload_inserido["latitude"] == -20.123456
    assert payload_inserido["longitude"] == -52.123456
    assert payload_inserido["id_monitor"] == 3
    assert payload_inserido["id_responsavel_legal"] == 4


def test_cadastrar_arvore_sem_monitor_nem_responsavel_grava_nulo(
    client, fake_supabase, foto_teste
):
    configurar_tabela(fake_supabase, "arvores", [{"id": 14}])

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        files={"foto": ("plantio.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["id_monitor"] is None
    assert payload_inserido["id_responsavel_legal"] is None


def test_cadastrar_arvore_sem_foto_funciona_para_arvore_em_semeadura(client, fake_supabase):
    """Árvore pode ser cadastrada antes do plantio (só semeada) — sem foto e
    sem data_plantio, os dois agora opcionais."""
    configurar_tabela(fake_supabase, "arvores", [{"id": 13, "url_foto_inicial": None}])

    res = client.post(
        "/api/arvores",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "data_semeadura": "2026-05-01",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()

    # regressão: sem essa checagem, tamanho_original/tamanho_final ficavam
    # como tupla (por causa da vírgula sobrando) e o campo "nome_arquivo"
    # virava lista em vez de None.
    assert body["performance_imagem"]["nome_arquivo"] is None
    assert body["performance_imagem"]["tamanho_original_kb"] is None
    assert body["performance_imagem"]["tamanho_comprimido_kb"] is None
    assert body["performance_imagem"]["reducao_percentual"] is None

    payload_inserido = fake_supabase.table("arvores").insert.call_args.args[0]
    assert payload_inserido["url_foto_inicial"] is None
    assert payload_inserido["data_plantio"] is None


def test_cadastrar_arvore_sem_foto_ainda_gera_qrcode(client, fake_supabase, monkeypatch):
    """Regressão: `extensao` só era definida dentro do `if foto is not None`,
    mas era usada (fora dele) pro nome do arquivo do QR Code — sem foto, isso
    quebrava com NameError, capturado silenciosamente pelo try/except do QR,
    deixando toda árvore sem foto também sem QR Code."""
    monkeypatch.setenv("FRONTEND_URL", "https://florescer.example")
    url_publica_fake = fake_supabase.storage.get_public_url.return_value
    configurar_tabela(fake_supabase, "arvores", [{"id": 14, "url_qrcode": url_publica_fake}])

    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["qrcode"]["url"] == url_publica_fake
    fake_supabase.table("arvores").update.assert_called_once()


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


def test_cadastrar_arvore_sem_campos_obrigatorios_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvores",
        data={"especie": "Ypê"},
    )

    assert res.status_code == 422


def test_apagar_arvore_sucesso_por_admin(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/arvore/1/apagar",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["status"] == "Árvore 1 apagada"
    fake_supabase.table("arvores").delete.assert_called_once()
    fake_supabase.table("arvores").eq.assert_any_call("id", 1)


def test_apagar_arvore_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/1/apagar",
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("arvores").delete.assert_not_called()


def test_apagar_arvore_sem_perfil_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(
        "/api/arvore/1/apagar",
        headers={"x-usuario-id": "user-sem-perfil"},
    )

    assert res.status_code == 403


def test_apagar_arvore_sem_header_retorna_422(client, fake_supabase):
    res = client.post("/api/arvore/1/apagar")

    assert res.status_code == 422


def test_apagar_arvore_erro_banco_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    tabela = fake_supabase.table("arvores")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post(
        "/api/arvore/1/apagar",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 500
    assert "Erro ao apagar árvore" in res.json()["detail"]


def test_editar_arvore_sucesso_pelo_dono(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 40,
                "cadastrado_por": "user-abc",
                "url_foto_inicial": "https://fake.supabase.co/foto-antiga.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/40/editar",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "data_plantio": "2026-09-10",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    assert "realizada" in res.json()["mensagem"]

    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["data_plantio"] == "2026-09-10"
    assert payload_edicao["status_viva"] is True
    fake_supabase.table("arvores").eq.assert_any_call("id", 40)


def test_editar_arvore_aceita_id_monitor_e_id_responsavel_legal(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 42, "cadastrado_por": "user-abc", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/42/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "id_monitor": "3",
            "id_responsavel_legal": "4",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["id_monitor"] == 3
    assert payload_edicao["id_responsavel_legal"] == 4


def test_editar_arvore_com_semeadura_plantio_e_local_destino_juntos(client, fake_supabase):
    """Regressão: uma edição anterior trocou a condição de data_plantio por
    data_semeadura e duplicou a chave data_plantio no dict (a segunda
    ocorrência, sem .isoformat(), sobrescrevia a primeira), além de ter
    apagado "local_destino" do payload sem querer. Este teste manda os três
    juntos pra garantir que nenhum dos três se perca ou volte cru."""
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 41,
                "cadastrado_por": "user-abc",
                "url_foto_inicial": "https://fake.supabase.co/foto-antiga.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/41/editar",
        data={
            "especie": "Ypê Amarelo",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "local_destino": "Espaço urbano",
            "data_semeadura": "2026-05-01",
            "data_plantio": "2026-09-10",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200

    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["local_destino"] == "Espaço urbano"
    assert payload_edicao["data_semeadura"] == "2026-05-01"
    assert payload_edicao["data_plantio"] == "2026-09-10"


def test_editar_arvore_sucesso_por_admin_que_nao_cadastrou(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 41, "cadastrado_por": "outro-user", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/arvore/41/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200


def test_editar_arvore_sem_ser_dono_nem_admin_retorna_403(client, fake_supabase):
    """Regressão: a condição de autorização já esteve invertida (usava `or`
    em vez de `and`), o que fazia até o próprio dono da árvore ser barrado."""
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 42, "cadastrado_por": "outro-user", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/42/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("arvores").update.assert_not_called()


def test_editar_arvore_sem_perfil_encontrado_nao_derruba_com_500(client, fake_supabase):
    """Usuário que cadastrou a própria árvore, mas sem linha em `perfis`
    (edge case) — não deve estourar IndexError, só considerar não-admin."""
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 43, "cadastrado_por": "user-abc", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(
        "/api/arvore/43/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200


def test_editar_arvore_inexistente_retorna_404(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.post(
        "/api/arvore/999/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 404
    fake_supabase.table("arvores").update.assert_not_called()


def test_editar_arvore_sem_foto_nova_preserva_foto_existente(client, fake_supabase):
    """Regressão: editar qualquer campo sem mandar foto nova não pode apagar
    a foto que a árvore já tinha (url_foto só era atribuída dentro do
    `if foto is not None`, e sem valor padrão isso ou quebrava com NameError
    ou, numa correção ingênua, sobrescrevia com None)."""
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 44,
                "cadastrado_por": "user-abc",
                "url_foto_inicial": "https://fake.supabase.co/foto-antiga.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/44/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "turma": "Pré I A",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["url_foto_inicial"] == "https://fake.supabase.co/foto-antiga.jpg"
    assert payload_edicao["turma"] == "Pré I A"

    # regressão: sem foto nova, url_ultima_foto não deve ser tocada — senão
    # uma edição de campo qualquer apagaria uma foto mais recente adicionada
    # depois via histórico (ver test_editar_arvore_sem_foto_nova_nao_mexe_em_url_ultima_foto).
    assert "url_ultima_foto" not in payload_edicao


def test_editar_arvore_sem_foto_nova_nao_mexe_em_url_ultima_foto(client, fake_supabase):
    """Regressão: url_ultima_foto pode já estar apontando pra uma foto mais
    recente que a inicial (gravada por um histórico posterior). Editar outro
    campo qualquer, sem mandar foto nova, não pode reverter isso de volta pra
    url_foto_inicial."""
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 46,
                "cadastrado_por": "user-abc",
                "url_foto_inicial": "https://fake.supabase.co/foto-antiga.jpg",
                "url_ultima_foto": "https://fake.supabase.co/foto-do-historico.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/46/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert "url_ultima_foto" not in payload_edicao


def test_editar_arvore_com_foto_nova_substitui_a_foto(client, fake_supabase, foto_teste):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 45,
                "cadastrado_por": "user-abc",
                "url_foto_inicial": "https://fake.supabase.co/foto-antiga.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])
    nova_url = fake_supabase.storage.get_public_url.return_value

    res = client.post(
        "/api/arvore/45/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        files={"foto": ("nova.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["url_foto_inicial"] == nova_url
    assert payload_edicao["url_ultima_foto"] == nova_url


def test_editar_arvore_marca_como_nao_sobreviveu(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 48, "cadastrado_por": "user-abc", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/48/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "false",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_edicao = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_edicao["status_viva"] is False


def test_editar_arvore_sem_status_viva_retorna_422(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 49, "cadastrado_por": "user-abc", "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/arvore/49/editar",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422
    fake_supabase.table("arvores").update.assert_not_called()


def test_editar_arvore_sem_header_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvore/46/editar",
        data={"especie": "Ypê", "nome_crianca": "Ely", "escola": "EE X"},
    )

    assert res.status_code == 422


def test_editar_arvore_sem_campos_obrigatorios_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvore/46/editar",
        data={},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422


def test_editar_arvore_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("arvores")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post(
        "/api/arvore/47/editar",
        data={
            "especie": "Ypê",
            "nome_crianca": "Ely",
            "escola": "EE X",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500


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
    configurar_tabela(fake_supabase, "arvores", [{"id": 1, "status_viva": True}])

    res = client.post(
        "/api/arvore/1/historico",
        data={
            "comentario": "A muda já está com 40cm",
            "etapa": "estufa",
            "altura": "40.5",
            "status_viva": "true",
        },
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados_historico"]["id"] == 5
    assert body["dados_arvore"]["id"] == 1

    payload_inserido = fake_supabase.table("historico_arvore").insert.call_args.args[0]
    assert payload_inserido["arvore_id"] == 1
    assert payload_inserido["comentario"] == "A muda já está com 40cm"
    assert payload_inserido["etapa"] == "estufa"
    assert payload_inserido["altura_cm"] == 40.5
    assert payload_inserido["registrado_por"] == "user-abc"

    # como esse envio tem foto, url_ultima_foto entra junto no update da árvore
    # (a foto do marco vira a capa do card).
    payload_status = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_status["status_viva"] is True
    assert payload_status["url_ultima_foto"] == payload_inserido["url_foto"]
    fake_supabase.table("arvores").eq.assert_any_call("id", 1)


def test_historico_post_com_data_evento_serializa_como_string(client, fake_supabase):
    """Regressão: data_evento chegava como objeto date puro no dict passado
    pro Supabase, e quebrava a serialização JSON de verdade contra o banco
    com 'Object of type date is not JSON serializable' (mascarado nos testes
    porque o Supabase é mockado)."""
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 6, "arvore_id": 1, "comentario": "Semeadura retroativa"}],
    )
    configurar_tabela(fake_supabase, "arvores", [{"id": 1, "status_viva": True}])

    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "semeadura", "data_evento": "2026-01-15", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200

    payload_inserido = fake_supabase.table("historico_arvore").insert.call_args.args[0]
    assert payload_inserido["data_evento"] == "2026-01-15"
    assert isinstance(payload_inserido["data_evento"], str)


def test_historico_post_marca_arvore_como_nao_sobreviveu(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 7, "arvore_id": 1, "comentario": "Não resistiu"}],
    )
    configurar_tabela(fake_supabase, "arvores", [{"id": 1, "status_viva": False}])

    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "pos_plantio", "comentario": "Não resistiu", "status_viva": "false"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_status = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_status == {"status_viva": False}


def test_historico_post_sem_status_viva_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "estufa", "altura": "10"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422
    fake_supabase.table("historico_arvore").insert.assert_not_called()


def test_historico_post_etapa_e_obrigatoria_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/arvore/1/historico",
        data={"comentario": "sem etapa"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422


def test_historico_post_sem_foto_funciona_so_com_altura(client, fake_supabase):
    """Regressão: foto virou opcional — dá pra registrar só uma medição de
    altura, sem precisar enviar foto nova toda visita."""
    configurar_tabela(
        fake_supabase, "historico_arvore", [{"id": 6, "arvore_id": 1, "altura_cm": 42.5}]
    )
    configurar_tabela(fake_supabase, "arvores", [{"id": 1, "status_viva": True}])

    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "estufa", "altura": "42.5", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("historico_arvore").insert.call_args.args[0]
    assert payload_inserido["url_foto"] is None
    assert payload_inserido["altura_cm"] == 42.5

    # sem foto nesse marco, url_ultima_foto não deve ser tocada (continua
    # apontando pra última foto real que a árvore já tinha).
    payload_status = fake_supabase.table("arvores").update.call_args.args[0]
    assert "url_ultima_foto" not in payload_status


def test_historico_post_sem_usuario_logado_retorna_422(client, fake_supabase, foto_teste):
    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "estufa"},
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 422


def test_historico_post_erro_interno_retorna_500(client, fake_supabase, foto_teste):
    fake_supabase.storage.upload.side_effect = Exception("bucket indisponível")

    res = client.post(
        "/api/arvore/1/historico",
        data={"etapa": "estufa", "status_viva": "true"},
        files={"foto": ("acompanhamento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500


def test_editar_historico_sucesso_pelo_registrador(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 5,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": None,
                "comentario": "40cm",
            }
        ],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": None, "status_viva": True}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/5/editar",
        data={
            "etapa": "plantio",
            "comentario": "Cresceu bastante",
            "altura": "55.5",
            "status_viva": "true",
        },
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 5

    payload_historico = fake_supabase.table("historico_arvore").update.call_args.args[0]
    assert payload_historico["etapa"] == "plantio"
    assert payload_historico["comentario"] == "Cresceu bastante"
    assert payload_historico["altura_cm"] == 55.5
    # sem foto nova: a chave nem deve entrar no payload de update.
    assert "url_foto" not in payload_historico

    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore == {"status_viva": True}


def test_editar_historico_sem_data_evento_nao_apaga_a_data_existente(client, fake_supabase):
    """Regressão: 'não desejo informar a data' no front manda a requisição
    sem data_evento — isso não pode zerar a data que o marco já tinha."""
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 14,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": None,
                "data_evento": "2026-06-01",
            }
        ],
    )
    configurar_tabela(
        fake_supabase, "arvores", [{"id": 1, "url_ultima_foto": None, "status_viva": True}]
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/14/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_historico = fake_supabase.table("historico_arvore").update.call_args.args[0]
    assert "data_evento" not in payload_historico


def test_editar_historico_com_data_evento_atualiza_normalmente(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 15,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": None,
                "data_evento": "2026-06-01",
            }
        ],
    )
    configurar_tabela(
        fake_supabase, "arvores", [{"id": 1, "url_ultima_foto": None, "status_viva": True}]
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/15/editar",
        data={"etapa": "estufa", "status_viva": "true", "data_evento": "2026-07-15"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_historico = fake_supabase.table("historico_arvore").update.call_args.args[0]
    assert payload_historico["data_evento"] == "2026-07-15"


def test_editar_historico_sucesso_por_admin_que_nao_registrou(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 6, "arvore_id": 1, "registrado_por": "outro-user", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase, "arvores", [{"id": 1, "url_ultima_foto": None, "status_viva": True}]
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/historico/6/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200


def test_editar_historico_sem_ser_registrador_nem_admin_retorna_403(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 7, "arvore_id": 1, "registrado_por": "outro-user", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase, "arvores", [{"id": 1, "url_ultima_foto": None, "status_viva": True}]
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/7/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("historico_arvore").update.assert_not_called()
    fake_supabase.table("arvores").update.assert_not_called()


def test_editar_historico_inexistente_retorna_404(client, fake_supabase):
    configurar_tabela(fake_supabase, "historico_arvore", [])

    res = client.post(
        "/api/historico/999/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 404


def test_editar_historico_arvore_nao_encontrada_retorna_404(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 8, "arvore_id": 999, "registrado_por": "user-abc", "url_foto": None}],
    )
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.post(
        "/api/historico/8/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 404


def test_editar_historico_troca_foto_quando_e_a_capa_atual(
    client, fake_supabase, foto_teste
):
    """O marco editado é dono da foto que hoje é a capa da árvore
    (url_ultima_foto == url_foto do marco) — trocar a foto do marco deve
    atualizar a capa também."""
    foto_antiga = "https://fake.supabase.co/foto-antiga-do-marco.jpg"
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 9,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": foto_antiga,
            }
        ],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": foto_antiga, "status_viva": True}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])
    nova_url = fake_supabase.storage.get_public_url.return_value

    res = client.post(
        "/api/historico/9/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        files={"foto": ("nova.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_historico = fake_supabase.table("historico_arvore").update.call_args.args[0]
    assert payload_historico["url_foto"] == nova_url

    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore["url_ultima_foto"] == nova_url


def test_editar_historico_troca_foto_nao_mexe_na_capa_quando_nao_e_a_mais_recente(
    client, fake_supabase, foto_teste
):
    """Um marco mais recente já assumiu a capa da árvore — editar a foto
    deste marco (mais antigo) não pode reverter a capa pra essa foto."""
    foto_antiga_do_marco = "https://fake.supabase.co/foto-antiga-do-marco.jpg"
    foto_da_capa_atual = "https://fake.supabase.co/foto-de-um-marco-mais-novo.jpg"
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 10,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": foto_antiga_do_marco,
            }
        ],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": foto_da_capa_atual, "status_viva": True}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/10/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        files={"foto": ("nova.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert "url_ultima_foto" not in payload_arvore


def test_editar_historico_marco_sem_foto_nao_rouba_capa_ja_existente(
    client, fake_supabase, foto_teste
):
    """Regressão: um marco que nunca teve foto, ao ganhar uma agora, NÃO pode
    virar a capa se a árvore já tem uma capa de verdade (do cadastro ou de
    outro marco) — só o fato desse marco especificamente não ter foto antes
    não significa que não havia nada pra proteger."""
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 11, "arvore_id": 1, "registrado_por": "user-abc", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": "https://fake.supabase.co/capa-do-cadastro.jpg", "status_viva": True}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/11/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        files={"foto": ("primeira.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert "url_ultima_foto" not in payload_arvore


def test_editar_historico_primeira_foto_da_arvore_vira_capa(
    client, fake_supabase, foto_teste
):
    """Quando a árvore ainda não tem capa nenhuma (nem do cadastro, nem de
    outro marco), a primeira foto adicionada a um marco vira a capa."""
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 12, "arvore_id": 1, "registrado_por": "user-abc", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": None, "status_viva": True}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])
    nova_url = fake_supabase.storage.get_public_url.return_value

    res = client.post(
        "/api/historico/12/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        files={"foto": ("primeira.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore["url_ultima_foto"] == nova_url


def test_editar_historico_sem_foto_nova_nao_mexe_em_url_ultima_foto(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 12,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": "https://fake.supabase.co/foto-do-marco.jpg",
            }
        ],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 1,
                "url_ultima_foto": "https://fake.supabase.co/foto-do-marco.jpg",
                "status_viva": True,
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/12/editar",
        data={"etapa": "estufa", "comentario": "só corrigindo o texto", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore == {"status_viva": True}


def test_editar_historico_marca_como_nao_sobreviveu(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 13, "arvore_id": 1, "registrado_por": "user-abc", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase, "arvores", [{"id": 1, "url_ultima_foto": None, "status_viva": True}]
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/13/editar",
        data={"etapa": "pos_plantio", "status_viva": "false"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore["status_viva"] is False


def test_editar_historico_sem_etapa_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/historico/1/editar",
        data={"status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422


def test_editar_historico_sem_status_viva_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/historico/1/editar",
        data={"etapa": "estufa"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422


def test_editar_historico_sem_header_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/historico/1/editar",
        data={"etapa": "estufa", "status_viva": "true"},
    )

    assert res.status_code == 422


def test_editar_historico_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("historico_arvore")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post(
        "/api/historico/1/editar",
        data={"etapa": "estufa", "status_viva": "true"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500
    assert "Erro ao editar dados de acompanhamento" in res.json()["detail"]


def test_apagar_historico_sucesso_pelo_registrador_sem_mexer_na_capa(client, fake_supabase):
    """Marco apagado não era o dono da capa atual — a árvore não deve ser
    atualizada nenhuma vez."""
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [
            {
                "id": 20,
                "arvore_id": 1,
                "registrado_por": "user-abc",
                "url_foto": "https://fake.supabase.co/foto-do-marco.jpg",
            }
        ],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 1,
                "url_ultima_foto": "https://fake.supabase.co/capa-atual.jpg",
                "url_foto_inicial": "https://fake.supabase.co/capa-do-cadastro.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/20/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    assert res.json()["status"] == "Marco 20 apagado"
    fake_supabase.table("historico_arvore").delete.assert_called_once()
    fake_supabase.table("arvores").update.assert_not_called()


def test_apagar_historico_sucesso_por_admin_que_nao_registrou(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 21, "arvore_id": 1, "registrado_por": "outro-user", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": None, "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/historico/21/apagar",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200


def test_apagar_historico_sem_ser_registrador_nem_admin_retorna_403(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 22, "arvore_id": 1, "registrado_por": "outro-user", "url_foto": None}],
    )
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "url_ultima_foto": None, "url_foto_inicial": None}],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/historico/22/apagar",
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("historico_arvore").delete.assert_not_called()


def test_apagar_historico_inexistente_retorna_404(client, fake_supabase):
    configurar_tabela(fake_supabase, "historico_arvore", [])

    res = client.post(
        "/api/historico/999/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 404


def test_apagar_historico_arvore_nao_encontrada_retorna_404(client, fake_supabase):
    configurar_tabela(
        fake_supabase,
        "historico_arvore",
        [{"id": 23, "arvore_id": 999, "registrado_por": "user-abc", "url_foto": None}],
    )
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.post(
        "/api/historico/23/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 404


def test_apagar_historico_era_a_capa_reverte_pro_proximo_marco_com_foto(client, fake_supabase):
    """Marco apagado era o dono da capa atual, e existe outro marco com foto
    — a capa deve passar pra foto desse outro marco (o mais recente)."""
    foto_do_marco_apagado = "https://fake.supabase.co/foto-apagada.jpg"
    foto_do_proximo_marco = "https://fake.supabase.co/foto-do-proximo.jpg"

    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 1,
                "url_ultima_foto": foto_do_marco_apagado,
                "url_foto_inicial": "https://fake.supabase.co/capa-do-cadastro.jpg",
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    # depois do delete, a rota faz uma NOVA busca em historico_arvore pra
    # achar o próximo marco com foto — o mock precisa devolver esse segundo
    # resultado a partir dessa chamada em diante.
    fake_supabase.table("historico_arvore").execute.side_effect = [
        resultado(
            [
                {
                    "id": 24,
                    "arvore_id": 1,
                    "registrado_por": "user-abc",
                    "url_foto": foto_do_marco_apagado,
                }
            ]
        ),
        resultado([]),  # retorno do .delete().execute()
        resultado([{"id": 18, "url_foto": foto_do_proximo_marco}]),
    ]

    res = client.post(
        "/api/historico/24/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore == {"url_ultima_foto": foto_do_proximo_marco}


def test_apagar_historico_era_a_capa_sem_outro_marco_reverte_pro_cadastro(client, fake_supabase):
    """Marco apagado era o dono da capa atual, e não existe nenhum outro
    marco com foto — a capa deve voltar pra foto do cadastro."""
    foto_do_marco_apagado = "https://fake.supabase.co/foto-apagada.jpg"
    foto_do_cadastro = "https://fake.supabase.co/capa-do-cadastro.jpg"

    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {
                "id": 1,
                "url_ultima_foto": foto_do_marco_apagado,
                "url_foto_inicial": foto_do_cadastro,
            }
        ],
    )
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    fake_supabase.table("historico_arvore").execute.side_effect = [
        resultado(
            [
                {
                    "id": 25,
                    "arvore_id": 1,
                    "registrado_por": "user-abc",
                    "url_foto": foto_do_marco_apagado,
                }
            ]
        ),
        resultado([]),  # retorno do .delete().execute()
        resultado([]),  # nenhum outro marco com foto
    ]

    res = client.post(
        "/api/historico/25/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_arvore = fake_supabase.table("arvores").update.call_args.args[0]
    assert payload_arvore == {"url_ultima_foto": foto_do_cadastro}


def test_apagar_historico_sem_header_retorna_422(client, fake_supabase):
    res = client.post("/api/historico/1/apagar")

    assert res.status_code == 422


def test_apagar_historico_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("historico_arvore")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post(
        "/api/historico/1/apagar",
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500
    assert "Erro ao apagar marco" in res.json()["detail"]
