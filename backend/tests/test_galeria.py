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


def test_listar_fotos_por_arvore_id_sucesso(client, fake_supabase):
    configurar_tabela(
        fake_supabase, "galeria_fotos_arvore", [{"id_galeria_fotos": 5}, {"id_galeria_fotos": 8}]
    )
    dados = [
        {"id": 5, "url_foto": "https://x/5.jpg", "legenda": "Turma", "cadastrado_por": "user-1"},
        {"id": 8, "url_foto": "https://x/8.jpg", "legenda": None, "cadastrado_por": "user-2"},
    ]
    configurar_tabela(fake_supabase, "galeria_fotos", dados)

    res = client.get("/api/galeria", params={"arvore_id": 42})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["quantidade"] == 2
    assert body["fotos"] == dados

    fake_supabase.table("galeria_fotos_arvore").eq.assert_called_once_with(
        "id_arvore", 42
    )
    fake_supabase.table("galeria_fotos").in_.assert_called_once_with("id", [5, 8])


def test_listar_fotos_por_arvore_id_sem_fotos_retorna_lista_vazia_nao_404(
    client, fake_supabase
):
    """Regressão: árvore sem foto nenhuma na galeria geral é um resultado
    válido, não um erro — não deve virar 404."""
    configurar_tabela(fake_supabase, "galeria_fotos_arvore", [])
    configurar_tabela(fake_supabase, "galeria_fotos", [])

    res = client.get("/api/galeria", params={"arvore_id": 999})

    assert res.status_code == 200
    body = res.json()
    assert body["quantidade"] == 0
    assert body["fotos"] == []
    fake_supabase.table("galeria_fotos").in_.assert_called_once_with("id", [])


def test_listar_fotos_sem_usuario_nem_arvore_retorna_422(client, fake_supabase):
    res = client.get("/api/galeria")

    assert res.status_code == 422
    assert "Informe x_usuario_id ou arvore_id" in res.json()["detail"]


def test_listar_fotos_usuario_tem_prioridade_sobre_arvore_id(client, fake_supabase):
    configurar_tabela(fake_supabase, "galeria_fotos", [{"id": 1, "cadastrado_por": "user-abc"}])

    res = client.get(
        "/api/galeria",
        params={"arvore_id": 42},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    fake_supabase.table("galeria_fotos").eq.assert_called_once_with(
        "cadastrado_por", "user-abc"
    )
    fake_supabase.table("galeria_fotos_arvore").select.assert_not_called()


def test_subir_foto_com_arvore_ids_vincula_a_galeria_fotos_arvore(
    client, fake_supabase, foto_teste
):
    configurar_tabela(fake_supabase, "galeria_fotos", [{"id": 10}])

    res = client.post(
        "/api/galeria",
        data={"arvore_ids": ["1", "2"]},
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["avisos"] == []

    chamadas = fake_supabase.table("galeria_fotos_arvore").insert.call_args_list
    assert len(chamadas) == 2
    assert chamadas[0].args[0] == {"id_arvore": 1, "id_galeria_fotos": 10}
    assert chamadas[1].args[0] == {"id_arvore": 2, "id_galeria_fotos": 10}


def test_subir_foto_sem_arvore_ids_nao_vincula_nada(client, fake_supabase, foto_teste):
    configurar_tabela(fake_supabase, "galeria_fotos", [{"id": 11}])

    res = client.post(
        "/api/galeria",
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("galeria_fotos_arvore").insert.assert_not_called()


def test_subir_foto_arvore_id_invalido_gera_aviso_sem_derrubar_upload(
    client, fake_supabase, foto_teste
):
    configurar_tabela(fake_supabase, "galeria_fotos", [{"id": 12}])
    fake_supabase.table("galeria_fotos_arvore").execute.side_effect = [
        Exception("árvore 999 não encontrada"),
    ]

    res = client.post(
        "/api/galeria",
        data={"arvore_ids": ["999"]},
        files={"foto": ("evento.jpg", foto_teste(), "image/jpeg")},
        headers={"x-usuario-id": "user-abc"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"]["id"] == 12
    assert len(body["avisos"]) == 1
    assert "999" in body["avisos"][0]
