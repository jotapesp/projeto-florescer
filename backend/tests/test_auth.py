from types import SimpleNamespace

from tests.helpers import configurar_tabela


def _configurar_login_sucesso(fake_client_login, user_id="user-1", email="a@b.com"):
    fake_client_login.auth.sign_in_with_password.return_value = SimpleNamespace(
        user=SimpleNamespace(id=user_id, email=email),
        session=SimpleNamespace(
            access_token="token-fake", refresh_token="refresh-fake", expires_in=3600
        ),
    )


def test_login_sucesso_retorna_dados_e_sessao(client, fake_supabase, fake_client_login):
    _configurar_login_sucesso(fake_client_login, user_id="user-1", email="admin@florescer.com")
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(
        "/api/auth/login", json={"email": "admin@florescer.com", "password": "senha123"}
    )

    assert res.status_code == 200
    body = res.json()
    assert body["dados_usuario"] == {
        "id": "user-1",
        "email": "admin@florescer.com",
        "role": "admin",
    }
    assert body["session"]["access_token"] == "token-fake"


def test_login_sem_perfil_cadastrado_usa_role_user_por_padrao(
    client, fake_supabase, fake_client_login
):
    _configurar_login_sucesso(fake_client_login)
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post("/api/auth/login", json={"email": "a@b.com", "password": "senha123"})

    assert res.status_code == 200
    assert res.json()["dados_usuario"]["role"] == "user"


def test_login_credenciais_invalidas_retorna_401(client, fake_supabase, fake_client_login):
    fake_client_login.auth.sign_in_with_password.side_effect = Exception(
        "Invalid login credentials"
    )

    res = client.post("/api/auth/login", json={"email": "a@b.com", "password": "errada"})

    assert res.status_code == 401
    assert "E-mail ou senha incorretos" in res.json()["detail"]


def test_login_nao_reutiliza_client_administrativo(client, fake_supabase, fake_client_login):
    """Regressão: login já sobrescreveu a sessão do client global (secret key)
    ao chamar sign_in_with_password nele, quebrando as chamadas admin
    seguintes com "User not allowed". O login deve usar sempre um client
    descartável (novo_client_autenticacao), nunca o `supabase` administrativo.
    """
    _configurar_login_sucesso(fake_client_login)
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    client.post("/api/auth/login", json={"email": "a@b.com", "password": "senha123"})

    fake_client_login.auth.sign_in_with_password.assert_called_once()
    fake_supabase.auth.sign_in_with_password.assert_not_called()


def test_buscar_usuario_retorna_email_nome_e_sobrenome(client, fake_supabase):
    fake_supabase.auth.admin.get_user_by_id.return_value = SimpleNamespace(
        user=SimpleNamespace(
            email="ely@florescer.com",
            user_metadata={"nome": "Ely", "sobrenome": "Jr"},
        )
    )

    res = client.get(
        "/api/user-1/dados", headers={"x-usuario-id": "quem-pede"}
    )

    assert res.status_code == 200
    assert res.json() == {
        "email": "ely@florescer.com",
        "nome": "Ely",
        "sobrenome": "Jr",
    }


def test_buscar_usuario_sem_nome_no_metadata_retorna_none(client, fake_supabase):
    """Usuários criados antes do nome/sobrenome existirem não têm essas
    chaves no user_metadata — a rota deve devolver None, não quebrar."""
    fake_supabase.auth.admin.get_user_by_id.return_value = SimpleNamespace(
        user=SimpleNamespace(email="antigo@florescer.com", user_metadata={})
    )

    res = client.get(
        "/api/user-2/dados", headers={"x-usuario-id": "quem-pede"}
    )

    assert res.status_code == 200
    assert res.json() == {
        "email": "antigo@florescer.com",
        "nome": None,
        "sobrenome": None,
    }


def test_buscar_usuario_com_user_metadata_none_nao_quebra(client, fake_supabase):
    """Regressão: user_metadata pode vir None (não só {}) da API do Supabase
    — sem o `or {}`, chamar .get() nele quebraria com AttributeError."""
    fake_supabase.auth.admin.get_user_by_id.return_value = SimpleNamespace(
        user=SimpleNamespace(email="antigo@florescer.com", user_metadata=None)
    )

    res = client.get(
        "/api/user-4/dados", headers={"x-usuario-id": "quem-pede"}
    )

    assert res.status_code == 200
    assert res.json() == {
        "email": "antigo@florescer.com",
        "nome": None,
        "sobrenome": None,
    }


def test_buscar_usuario_erro_retorna_500(client, fake_supabase):
    fake_supabase.auth.admin.get_user_by_id.side_effect = Exception("não encontrado")

    res = client.get(
        "/api/user-3/dados", headers={"x-usuario-id": "quem-pede"}
    )

    assert res.status_code == 500
