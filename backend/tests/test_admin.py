from types import SimpleNamespace

import pytest

from tests.helpers import configurar_tabela

PAPEIS = [
    ("monitor", "monitores", "id_monitor"),
    ("responsavel", "responsaveis", "id_responsavel_legal"),
]


def _configurar_create_user(fake_supabase, novo_id="novo-user-id"):
    fake_supabase.auth.admin.create_user.return_value = SimpleNamespace(
        user=SimpleNamespace(id=novo_id)
    )


def test_cadastrar_usuario_como_admin_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-1")

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "role": "user",
            "nome": "Ely",
            "sobrenome": "Jr",
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "novo-1"
    assert "novo@florescer.com" in body["mensagem"]

    # regressão: nome/sobrenome precisam ir em "user_metadata" (chave de
    # primeiro nível), não em "options.data" — esse último é o formato do
    # sign_up() client-side, e a Admin API do Supabase o ignora silenciosamente.
    fake_supabase.auth.admin.create_user.assert_called_once_with(
        {
            "email": "novo@florescer.com",
            "password": "senha123",
            "email_confirm": True,
            "user_metadata": {"nome": "Ely", "sobrenome": "Jr"},
        }
    )


def test_cadastrar_usuario_sem_nome_e_sobrenome_usa_none_no_metadata(
    client, fake_supabase
):
    """nome/sobrenome são opcionais no schema — a obrigatoriedade de
    preencher ao menos o nome é responsabilidade do frontend."""
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-4")

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    fake_supabase.auth.admin.create_user.assert_called_once_with(
        {
            "email": "novo@florescer.com",
            "password": "senha123",
            "email_confirm": True,
            "user_metadata": {"nome": None, "sobrenome": None},
        }
    )


def test_cadastrar_usuario_com_nome_e_sobrenome_null_explicito_nao_quebra(
    client, fake_supabase
):
    """Regressão: nome/sobrenome tipados como `str = None` (sem Optional)
    aceitavam o campo omitido, mas quebravam com 422 se `null` viesse
    explícito no corpo — exatamente o que um front que manda
    `sobrenome: sobrenome || null` faz."""
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-5")

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": None,
            "sobrenome": None,
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200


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


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_caminho_a_cria_e_vincula_arvores(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-a")
    configurar_tabela(fake_supabase, tabela, [{"id": 50, "nome": "Ely"}])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": "Ely",
            campo: {"cod_identificacao": "COD-1", "arvore_ids": [10, 11]},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []

    fake_supabase.table(tabela).insert.assert_called_once_with(
        {"nome": "Ely", "cod_identificacao": "COD-1", "user_id": "novo-a"}
    )
    tabela_arvores = fake_supabase.table("arvores")
    assert tabela_arvores.update.call_count == 2
    tabela_arvores.update.assert_any_call({coluna_arvore: 50})
    tabela_arvores.eq.assert_any_call("id", 10)
    tabela_arvores.eq.assert_any_call("id", 11)


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_caminho_b_cria_sem_vincular_arvore(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-b")
    configurar_tabela(fake_supabase, tabela, [{"id": 51, "nome": "Ely"}])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": "Ely",
            campo: {"cod_identificacao": "COD-2"},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table(tabela).insert.assert_called_once_with(
        {"nome": "Ely", "cod_identificacao": "COD-2", "user_id": "novo-b"}
    )
    fake_supabase.table("arvores").update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_caminho_c_associa_existente_sem_user_id(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-c")
    configurar_tabela(fake_supabase, tabela, [{"id": 7, "nome": "Ana", "user_id": None}])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": "Ely",
            campo: {"associar_existente_id": 7},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table(tabela).update.assert_called_once_with({"user_id": "novo-c"})
    fake_supabase.table(tabela).eq.assert_any_call("id", 7)
    fake_supabase.table(tabela).insert.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_caminho_c_id_inexistente_gera_aviso(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-d")
    configurar_tabela(fake_supabase, tabela, [])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            campo: {"associar_existente_id": 999},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "novo-d"
    assert len(body["avisos"]) == 1
    assert "999" in body["avisos"][0]
    fake_supabase.table(tabela).update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_caminho_c_ja_vinculado_gera_aviso_sem_sobrescrever(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-e")
    configurar_tabela(fake_supabase, tabela, [{"id": 7, "nome": "Ana", "user_id": "outro-user"}])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            campo: {"associar_existente_id": 7},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert len(body["avisos"]) == 1
    assert "já tem um usuário vinculado" in body["avisos"][0]
    fake_supabase.table(tabela).update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_cadastrar_usuario_erro_ao_vincular_nao_derruba_cadastro(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-f")
    fake_supabase.table(tabela).insert.side_effect = Exception("falha no insert")

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": "Ely",
            campo: {"cod_identificacao": "X"},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["id"] == "novo-f"
    assert len(body["avisos"]) == 1
    assert "Erro ao vincular" in body["avisos"][0]


def test_cadastrar_usuario_monitor_e_responsavel_juntos(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-g")
    configurar_tabela(fake_supabase, "monitores", [{"id": 1}])
    configurar_tabela(fake_supabase, "responsaveis", [{"id": 2}])

    res = client.post(
        "/api/admin/usuarios",
        json={
            "email": "novo@florescer.com",
            "password": "senha123",
            "nome": "Ely",
            "monitor": {"cod_identificacao": "M1"},
            "responsavel": {"cod_identificacao": "R1"},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("monitores").insert.assert_called_once()
    fake_supabase.table("responsaveis").insert.assert_called_once()


def test_cadastrar_usuario_sem_monitor_nem_responsavel_nao_toca_tabelas(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    _configurar_create_user(fake_supabase, novo_id="novo-h")

    res = client.post(
        "/api/admin/usuarios",
        json={"email": "novo@florescer.com", "password": "senha123"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("monitores").insert.assert_not_called()
    fake_supabase.table("responsaveis").insert.assert_not_called()


def test_listar_usuarios_como_admin_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    # regressão: list_users() já devolve a lista de usuários diretamente,
    # não um objeto com atributo `.users` — mockar como lista simples aqui
    # garante que o teste quebra se main.py tentar acessar `.users` de novo.
    fake_supabase.auth.admin.list_users.return_value = [
        {"id": "user-1", "email": "a@florescer.com"},
        {"id": "user-2", "email": "b@florescer.com"},
    ]

    res = client.get("/api/admin/usuarios", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["dados"] == [
        {"id": "user-1", "email": "a@florescer.com"},
        {"id": "user-2", "email": "b@florescer.com"},
    ]


def test_listar_usuarios_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.get("/api/admin/usuarios", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 403
    fake_supabase.auth.admin.list_users.assert_not_called()


def test_listar_usuarios_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.get("/api/admin/usuarios", headers={"x-usuario-id": "usuario-inexistente"})

    assert res.status_code == 403


def test_listar_usuarios_sem_header_retorna_422(client, fake_supabase):
    res = client.get("/api/admin/usuarios")

    assert res.status_code == 422


def test_listar_usuarios_erro_list_users_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.auth.admin.list_users.side_effect = Exception("falhou")

    res = client.get("/api/admin/usuarios", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 500
    assert "Erro ao listar usuários" in res.json()["detail"]
