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


def test_listar_responsaveis_sem_token_como_admin_filtra(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase, "responsaveis", [{"id": 1, "nome": "Ana", "id_token": None}]
    )

    res = client.get(
        "/api/responsaveis",
        params={"sem_token": True},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    fake_supabase.table("responsaveis").filter.assert_called_once_with(
        "id_token", "is", "null"
    )


def test_listar_responsaveis_sem_token_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.get(
        "/api/responsaveis",
        params={"sem_token": True},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("responsaveis").filter.assert_not_called()


def test_listar_responsaveis_disponivel_ainda_funciona_com_sem_token_no_signature(
    client, fake_supabase
):
    # regressão: os dois filtros (disponivel, sem_token) viviam em blocos `if`
    # separados em vez de if/elif, então marcar disponivel=true sozinho fazia
    # o segundo bloco sobrescrever o resultado com a lista inteira sem filtro.
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase, "responsaveis", [{"id": 1, "nome": "Ana", "user_id": None}]
    )

    res = client.get(
        "/api/responsaveis",
        params={"disponivel": True},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    fake_supabase.table("responsaveis").filter.assert_called_once_with(
        "user_id", "is", "null"
    )


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_sem_header_retorna_422(client, fake_supabase, recurso):
    res = client.get(f"/api/{recurso}")

    assert res.status_code == 422


@pytest.mark.parametrize("recurso", RECURSOS)
def test_listar_erro_banco_retorna_500(client, fake_supabase, recurso):
    fake_supabase.table(recurso).execute.side_effect = Exception("conexão recusada")

    res = client.get(f"/api/{recurso}", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 500


COLUNA_VINCULO = {"monitores": "id_monitor", "responsaveis": "id_responsavel_legal"}


@pytest.mark.parametrize("recurso", RECURSOS)
def test_criar_sem_arvore_id_nao_vincula_nada(client, fake_supabase, recurso):
    configurar_tabela(
        fake_supabase, recurso, [{"id": 10, "nome": "Ana", "cod_identificacao": None}]
    )

    res = client.post(f"/api/{recurso}", data={"nome": "Ana"})

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["dados"] == {"id": 10, "nome": "Ana", "cod_identificacao": None}
    fake_supabase.table(recurso).insert.assert_called_once_with(
        {"nome": "Ana", "cod_identificacao": None}
    )
    fake_supabase.table("arvores").update.assert_not_called()


@pytest.mark.parametrize("recurso", RECURSOS)
def test_criar_com_arvore_id_existente_vincula(client, fake_supabase, recurso):
    configurar_tabela(fake_supabase, "arvores", [{"id": 42, "nome_crianca": "Ely"}])
    configurar_tabela(
        fake_supabase, recurso, [{"id": 10, "nome": "Ana", "cod_identificacao": "COD-1"}]
    )

    res = client.post(
        f"/api/{recurso}",
        data={"nome": "Ana", "cod_identificacao": "COD-1", "arvore_id": 42},
    )

    assert res.status_code == 200
    body = res.json()
    # regressão: a resposta precisa continuar sendo o registro criado
    # (monitor/responsável), não o retorno do UPDATE em arvores que roda
    # em seguida — as duas chamadas compartilham a mesma tabela mockada.
    assert body["dados"] == {"id": 10, "nome": "Ana", "cod_identificacao": "COD-1"}

    tabela_arvores = fake_supabase.table("arvores")
    tabela_arvores.update.assert_called_once_with({COLUNA_VINCULO[recurso]: 10})
    tabela_arvores.eq.assert_any_call("id", 42)


@pytest.mark.parametrize("recurso", RECURSOS)
def test_criar_com_arvore_id_inexistente_retorna_404_sem_criar_registro_orfao(
    client, fake_supabase, recurso
):
    configurar_tabela(fake_supabase, "arvores", [])

    res = client.post(f"/api/{recurso}", data={"nome": "Ana", "arvore_id": 999})

    assert res.status_code == 404
    # regressão: a validação da árvore precisa acontecer ANTES do insert,
    # senão um monitor/responsável órfão fica gravado mesmo com o 404.
    fake_supabase.table(recurso).insert.assert_not_called()


@pytest.mark.parametrize("recurso", RECURSOS)
def test_criar_sem_nome_retorna_422(client, fake_supabase, recurso):
    res = client.post(f"/api/{recurso}", data={})

    assert res.status_code == 422


@pytest.mark.parametrize("recurso", RECURSOS)
def test_criar_erro_banco_retorna_500(client, fake_supabase, recurso):
    fake_supabase.table(recurso).execute.side_effect = Exception("conexão recusada")

    res = client.post(f"/api/{recurso}", data={"nome": "Ana"})

    assert res.status_code == 500
