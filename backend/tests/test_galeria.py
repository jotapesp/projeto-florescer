from tests.helpers import configurar_tabela


def test_listar_fotos_admin_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    dados = [
        {"id": 1, "url_foto": "https://x/1.jpg", "legenda": "Evento na escola", "cadastrado_por": "user-1"},
        {"id": 2, "url_foto": "https://x/2.jpg", "legenda": None, "cadastrado_por": "user-2"},
    ]
    configurar_tabela(fake_supabase, "galeria_fotos", dados)

    res = client.get("/api/admin/galeria", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["quantidade"] == 2
    assert body["fotos"] == dados


def test_listar_fotos_admin_filtra_por_cadastrado_por(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, "galeria_fotos", [])

    res = client.get(
        "/api/admin/galeria",
        params={"cadastrado_por": "user-123"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    fake_supabase.table("galeria_fotos").eq.assert_called_once_with(
        "cadastrado_por", "user-123"
    )


def test_listar_fotos_admin_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.get("/api/admin/galeria", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 403
    assert "restrito a administradores" in res.json()["detail"]


def test_listar_fotos_admin_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.get("/api/admin/galeria", headers={"x-usuario-id": "usuario-inexistente"})

    assert res.status_code == 403


def test_listar_fotos_admin_sem_header_retorna_422(client, fake_supabase):
    res = client.get("/api/admin/galeria")

    assert res.status_code == 422


def test_listar_fotos_admin_erro_banco_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    tabela = fake_supabase.table("galeria_fotos")
    tabela.execute.side_effect = Exception("conexão recusada")

    res = client.get("/api/admin/galeria", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 500
    assert "Erro ao buscar imagens" in res.json()["detail"]


def test_subir_foto_sucesso(client, fake_supabase, foto_teste):
    configurar_tabela(
        fake_supabase,
        "galeria_fotos",
        [{"id": 10, "url_foto": "https://fake", "legenda": "Mutirão de plantio", "cadastrado_por": "user-abc"}],
    )

    res = client.post(
        "/api/galeria",
        data={"legenda": "Mutirão de plantio"},
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 10
    assert "reducao_percentual" in body["performance_imagem"]

    fake_supabase.storage.from_.assert_any_call("fotos-publicas")
    payload_inserido = fake_supabase.table("galeria_fotos").insert.call_args.args[0]
    assert payload_inserido["legenda"] == "Mutirão de plantio"
    assert payload_inserido["cadastrado_por"] == "user-abc"
    assert payload_inserido["url_foto"].startswith("https://")


def test_subir_foto_sem_legenda_e_opcional(client, fake_supabase, foto_teste):
    configurar_tabela(fake_supabase, "galeria_fotos", [{"id": 11}])

    res = client.post(
        "/api/galeria",
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    payload_inserido = fake_supabase.table("galeria_fotos").insert.call_args.args[0]
    assert payload_inserido["legenda"] is None


def test_subir_foto_sem_header_retorna_422(client, fake_supabase, foto_teste):
    res = client.post(
        "/api/galeria",
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
    )

    assert res.status_code == 422


def test_subir_foto_sem_arquivo_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/galeria",
        data={"legenda": "Sem foto"},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 422


def test_subir_foto_falha_no_upload_retorna_500(client, fake_supabase, foto_teste):
    fake_supabase.storage.upload.side_effect = Exception("bucket indisponível")

    res = client.post(
        "/api/galeria",
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 500
    assert "Erro interno no servidor" in res.json()["detail"]


def test_listar_fotos_por_usuario_sucesso(client, fake_supabase):
    dados = [{"id": 1, "url_foto": "https://x/1.jpg", "legenda": "Minha foto", "cadastrado_por": "user-abc"}]
    configurar_tabela(fake_supabase, "galeria_fotos", dados)

    res = client.get("/api/galeria", headers={"x-usuario-id": "user-abc"})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["quantidade"] == 1
    assert body["fotos"] == dados

    fake_supabase.table("galeria_fotos").eq.assert_called_once_with(
        "cadastrado_por", "user-abc"
    )


def test_listar_fotos_por_usuario_nao_precisa_ser_admin(client, fake_supabase):
    """Regressão: essa rota é de autoatendimento (qualquer usuário vê só as
    próprias fotos) — não deve consultar a tabela `perfis` nem exigir role."""
    configurar_tabela(fake_supabase, "galeria_fotos", [])

    res = client.get("/api/galeria", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 200
    perfis_chamadas = [
        chamada for chamada in fake_supabase.table.call_args_list if chamada.args == ("perfis",)
    ]
    assert perfis_chamadas == []


def test_listar_fotos_por_usuario_sem_header_retorna_422(client, fake_supabase):
    res = client.get("/api/galeria")

    assert res.status_code == 422


def test_listar_fotos_por_usuario_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("galeria_fotos")
    tabela.execute.side_effect = Exception("falhou")

    res = client.get("/api/galeria", headers={"x-usuario-id": "user-abc"})

    assert res.status_code == 500
    assert "Erro ao buscar imagens" in res.json()["detail"]
