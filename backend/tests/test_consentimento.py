from datetime import date

from tests.helpers import configurar_tabela


def test_confirmar_consentimento_como_admin_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [{"id": 5, "consentimento_imagem": False}])
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/admin/confirmar-consentimento/5",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    tabela_arvores = fake_supabase.table("arvores")
    tabela_arvores.update.assert_called_once_with(
        {"consentimento_imagem": True, "data_consentimento": date.today().isoformat()}
    )
    tabela_arvores.eq.assert_any_call("id", 5)


def test_confirmar_consentimento_arvore_nao_encontrada_retorna_404(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [])
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/admin/confirmar-consentimento/999",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 404
    fake_supabase.table("perfis").select.assert_not_called()


def test_confirmar_consentimento_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [{"id": 5, "consentimento_imagem": False}])
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/admin/confirmar-consentimento/5",
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("arvores").update.assert_not_called()


def test_confirmar_consentimento_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "arvores", [{"id": 5, "consentimento_imagem": False}])
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(
        "/api/admin/confirmar-consentimento/5",
        headers={"x-usuario-id": "usuario-inexistente"},
    )

    assert res.status_code == 403


def test_confirmar_consentimento_sem_header_retorna_422(client, fake_supabase):
    res = client.post("/api/admin/confirmar-consentimento/5")

    assert res.status_code == 422


def test_buscar_consentimento_pendentes_filtra_not_is_true(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase,
        "arvores",
        [{"id": 1, "consentimento_imagem": False}, {"id": 2, "consentimento_imagem": None}],
    )

    res = client.get(
        "/api/admin/listar-consentimento",
        params={"todos": False},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados"] == [
        {"id": 1, "consentimento_imagem": False},
        {"id": 2, "consentimento_imagem": None},
    ]
    fake_supabase.table("arvores").filter.assert_called_once_with(
        "consentimento_imagem", "not.is", "true"
    )


def test_buscar_consentimento_todos_nao_filtra(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase,
        "arvores",
        [
            {"id": 1, "consentimento_imagem": False},
            {"id": 2, "consentimento_imagem": True},
        ],
    )

    res = client.get(
        "/api/admin/listar-consentimento",
        params={"todos": True},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert len(res.json()["dados"]) == 2
    fake_supabase.table("arvores").filter.assert_not_called()


def test_buscar_consentimento_lista_vazia_retorna_200(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.get(
        "/api/admin/listar-consentimento",
        params={"todos": False},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["dados"] == []


def test_buscar_consentimento_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.get(
        "/api/admin/listar-consentimento",
        params={"todos": False},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("arvores").select.assert_not_called()


def test_buscar_consentimento_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.get(
        "/api/admin/listar-consentimento",
        params={"todos": False},
        headers={"x-usuario-id": "usuario-inexistente"},
    )

    assert res.status_code == 403


def test_buscar_consentimento_sem_todos_retorna_422(client, fake_supabase):
    res = client.get(
        "/api/admin/listar-consentimento",
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422


def test_buscar_consentimento_sem_header_retorna_422(client, fake_supabase):
    res = client.get("/api/admin/listar-consentimento", params={"todos": False})

    assert res.status_code == 422
