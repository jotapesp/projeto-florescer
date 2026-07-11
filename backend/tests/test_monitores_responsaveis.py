import pytest

from tests.helpers import configurar_tabela

RECURSOS = ["monitores", "responsaveis"]


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_sem_filtro_devolve_todos_sem_exigir_admin(client, fake_supabase, recurso):
    dados = [{"id": 1, "nome": "Ana", "user_id": None}]
    configurar_tabela(fake_supabase, recurso, dados)

    res = client.get(f"/api/{recurso}", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["dados"] == dados
    fake_supabase.table(recurso).filter.assert_not_called()
    fake_supabase.table("perfis").select.assert_not_called()


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_disponivel_como_admin_filtra_sem_user_id(client, fake_supabase, recurso):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, recurso, [{"id": 1, "nome": "Ana", "user_id": None}])

    res = client.get(
        f"/api/{recurso}",
        params={"disponivel": True},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    fake_supabase.table(recurso).filter.assert_called_once_with("user_id", "is", "null")


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_disponivel_sem_ser_admin_retorna_403(client, fake_supabase, recurso):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.get(
        f"/api/{recurso}",
        params={"disponivel": True},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table(recurso).filter.assert_not_called()


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_disponivel_sem_perfil_encontrado_retorna_403(client, fake_supabase, recurso):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.get(
        f"/api/{recurso}",
        params={"disponivel": True},
        headers={"x-usuario-id": "usuario-inexistente"},
    )

    assert res.status_code == 403


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_disponivel_false_nao_filtra(client, fake_supabase, recurso):
    configurar_tabela(fake_supabase, recurso, [{"id": 1, "nome": "Ana", "user_id": "user-1"}])

    res = client.get(
        f"/api/{recurso}",
        params={"disponivel": False},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 200
    fake_supabase.table(recurso).filter.assert_not_called()
    fake_supabase.table("perfis").select.assert_not_called()


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_sem_header_retorna_422(client, fake_supabase, recurso):
    res = client.get(f"/api/{recurso}")

    assert res.status_code == 422


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_erro_banco_retorna_500(client, fake_supabase, recurso):
    fake_supabase.table(recurso).execute.side_effect = Exception("conexão recusada")

    res = client.get(f"/api/{recurso}", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 500
