from types import SimpleNamespace

from tests.helpers import configurar_tabela


def _configurar_create_user(fake_supabase, novo_id="novo-user-id"):
    fake_supabase.auth.admin.create_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=novo_id)
    )


def test_cadastrar_usuario_como_admin_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-1")

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123", "role": "user"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "novo-1"
    assert "novo@florescer.com" in body["mensagem"]

    fake_supabase.auth.admin.create_user.assert_called_once_with(
        {"email": "novo@florescer.com", "password": "senha123", "email_confirm": True}
    )


def test_cadastrar_usuario_com_role_admin_atualiza_perfil(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-2")

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novoadmin@florescer.com", "password": "senha123", "role": "admin"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    tabela_perfis = fake_supabase.table("perfis")
    tabela_perfis.update.assert_called_once_with({"role": "admin"})
    tabela_perfis.eq.assert_any_call("id", "novo-2")


def test_cadastrar_usuario_role_padrao_nao_atualiza_perfil(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-3")

    client.post(
        "/api/admin/usuarios",
        json={"email": "user@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "admin-1"},
    )

    fake_supabase.table("perfis").update.assert_not_called()


def test_cadastrar_usuario_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    assert "Apenas administradores" in res.json()["detail"]
    fake_supabase.auth.admin.create_user.assert_not_called()


def test_cadastrar_usuario_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "usuario-inexistente"},
    )

    assert res.status_code == 403


def test_cadastrar_usuario_falha_ao_criar_no_auth_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.auth.admin.create_user.side_effect = Exception("User not allowed")

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 500
    assert "Erro ao criar usuário" in res.json()["detail"]


def test_cadastrar_usuario_sem_header_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
    )

    assert res.status_code == 422


def test_cadastrar_usuario_email_invalido_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/admin/usuarios",
        json={"email": "nao-e-email", "password": "senha123"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422
