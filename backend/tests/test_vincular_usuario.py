import pytest

from tests.helpers import configurar_tabela, resultado

PAPEIS = [
    ("monitor", "monitores", "id_monitor"),
    ("responsavel", "responsaveis", "id_responsavel_legal"),
]

URL = "/api/admin/usuarios/user-alvo/vinculos"


def test_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(URL, json={}, headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 403


def test_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(URL, json={}, headers={"x-usuario-id": "inexistente"})

    assert res.status_code == 403


def test_sem_header_retorna_422(client, fake_supabase):
    res = client.post(URL, json={})

    assert res.status_code == 422


def test_sem_monitor_nem_responsavel_nao_toca_tabelas(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])

    res = client.post(URL, json={}, headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("monitores").select.assert_not_called()
    fake_supabase.table("responsaveis").select.assert_not_called()


def test_erro_generico_fora_dos_papeis_retorna_500(client, fake_supabase):
    fake_supabase.table("perfis").execute.side_effect = Exception("banco fora do ar")

    res = client.post(URL, json={}, headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 500


# --- já tem vínculo: atualiza dados + sincroniza árvores ---


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ja_vinculado_atualiza_nome_e_codigo(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, tabela, [{"id": 5, "user_id": "user-alvo"}])
    fake_supabase.table("arvores").execute.side_effect = [resultado([])]

    res = client.post(
        URL,
        json={campo: {"nome": "Ana Nova", "cod_identificacao": "COD-X"}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table(tabela).update.assert_any_call(
        {"nome": "Ana Nova", "cod_identificacao": "COD-X"}
    )


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ja_vinculado_remove_arvore_que_saiu_da_lista(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, tabela, [{"id": 5, "user_id": "user-alvo"}])
    fake_supabase.table("arvores").execute.side_effect = [
        resultado([{"id": 10}]),
        resultado([]),
    ]

    res = client.post(
        URL,
        json={campo: {"arvore_ids": []}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    tabela_arvores = fake_supabase.table("arvores")
    tabela_arvores.update.assert_called_once_with({coluna_arvore: None})
    tabela_arvores.eq.assert_any_call("id", 10)


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ja_vinculado_mantem_arvore_sem_revalidar(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, tabela, [{"id": 5, "user_id": "user-alvo"}])
    # só UMA resposta configurada: se a árvore já vinculada e mantida na
    # lista nova for revalidada por engano (regressão do bug de comparar
    # int com lista de dicts), o código pediria uma segunda `.execute()`
    # aqui e estouraria StopIteration, virando um aviso indevido.
    fake_supabase.table("arvores").execute.side_effect = [resultado([{"id": 11}])]

    res = client.post(
        URL,
        json={campo: {"arvore_ids": [11]}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("arvores").update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ja_vinculado_adiciona_arvore_livre(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, tabela, [{"id": 5, "user_id": "user-alvo"}])
    fake_supabase.table("arvores").execute.side_effect = [
        resultado([]),
        resultado([{coluna_arvore: None}]),
        resultado([]),
    ]

    res = client.post(
        URL,
        json={campo: {"arvore_ids": [12]}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    tabela_arvores = fake_supabase.table("arvores")
    tabela_arvores.update.assert_called_once_with({coluna_arvore: 5})
    tabela_arvores.eq.assert_any_call("id", 12)


@pytest.mark.parametrize(
    "campo,tabela,coluna_arvore,mensagem",
    [
        ("monitor", "monitores", "id_monitor", "já possui monitor"),
        ("responsavel", "responsaveis", "id_responsavel_legal", "já possui responsável"),
    ],
)
def test_ja_vinculado_nao_sobrescreve_arvore_de_outra_pessoa(
    client, fake_supabase, campo, tabela, coluna_arvore, mensagem
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, tabela, [{"id": 5, "user_id": "user-alvo"}])
    fake_supabase.table("arvores").execute.side_effect = [
        resultado([]),
        resultado([{coluna_arvore: 99}]),
    ]

    res = client.post(
        URL,
        json={campo: {"arvore_ids": [13]}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    avisos = res.json()["avisos"]
    assert len(avisos) == 1
    assert mensagem in avisos[0]
    fake_supabase.table("arvores").update.assert_not_called()


# --- ainda não tem vínculo: caminhos (a)/(b)/(c) da criação, aplicados depois ---


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_caminho_c_associa_existente_livre(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [
        resultado([]),
        resultado([{"id": 7, "user_id": None}]),
        resultado([]),
    ]

    res = client.post(
        URL,
        json={campo: {"associar_existente_id": 7}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table(tabela).update.assert_called_once_with({"user_id": "user-alvo"})
    fake_supabase.table(tabela).insert.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_caminho_c_id_inexistente_gera_aviso(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [resultado([]), resultado([])]

    res = client.post(
        URL,
        json={campo: {"associar_existente_id": 999}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    avisos = res.json()["avisos"]
    assert len(avisos) == 1
    assert "999" in avisos[0]
    fake_supabase.table(tabela).update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_caminho_c_ja_tem_usuario_gera_aviso(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [
        resultado([]),
        resultado([{"id": 7, "user_id": "outro-user"}]),
    ]

    res = client.post(
        URL,
        json={campo: {"associar_existente_id": 7}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    avisos = res.json()["avisos"]
    assert len(avisos) == 1
    assert "já tem um usuário vinculado" in avisos[0]
    fake_supabase.table(tabela).update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_cria_do_zero_sem_arvores(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [
        resultado([]),
        resultado([{"id": 20}]),
    ]

    res = client.post(
        URL,
        json={campo: {"nome": "Nova Pessoa", "cod_identificacao": "COD-9"}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table(tabela).insert.assert_called_once_with(
        {"nome": "Nova Pessoa", "cod_identificacao": "COD-9", "user_id": "user-alvo"}
    )
    fake_supabase.table("arvores").update.assert_not_called()


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_cria_do_zero_com_arvores(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [
        resultado([]),
        resultado([{"id": 21}]),
    ]

    res = client.post(
        URL,
        json={campo: {"nome": "Nova Pessoa", "arvore_ids": [30, 31]}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    tabela_arvores = fake_supabase.table("arvores")
    assert tabela_arvores.update.call_count == 2
    tabela_arvores.update.assert_any_call({coluna_arvore: 21})
    tabela_arvores.eq.assert_any_call("id", 30)
    tabela_arvores.eq.assert_any_call("id", 31)


@pytest.mark.parametrize("campo,tabela,coluna_arvore", PAPEIS)
def test_ainda_nao_vinculado_erro_ao_criar_gera_aviso_sem_derrubar(
    client, fake_supabase, campo, tabela, coluna_arvore
):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table(tabela).execute.side_effect = [
        resultado([]),
        Exception("falha no insert"),
    ]

    res = client.post(
        URL,
        json={campo: {"nome": "Nova"}},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert len(body["avisos"]) == 1
    assert "Erro ao vincular" in body["avisos"][0]


def test_criar_do_zero_monitor_e_responsavel_juntos_nao_misturam_codigo(
    client, fake_supabase
):
    # regressão: o insert de responsaveis chegou a usar
    # dados.monitor.cod_identificacao por engano (copy-paste) em vez de
    # dados.responsavel.cod_identificacao — esse teste só passa se cada
    # tabela receber o código do seu próprio papel.
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    fake_supabase.table("monitores").execute.side_effect = [
        resultado([]),
        resultado([{"id": 40}]),
    ]
    fake_supabase.table("responsaveis").execute.side_effect = [
        resultado([]),
        resultado([{"id": 41}]),
    ]

    res = client.post(
        URL,
        json={
            "monitor": {"nome": "Ana", "cod_identificacao": "COD-MONITOR"},
            "responsavel": {"nome": "Bia", "cod_identificacao": "COD-RESP"},
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["avisos"] == []
    fake_supabase.table("monitores").insert.assert_called_once_with(
        {"nome": "Ana", "cod_identificacao": "COD-MONITOR", "user_id": "user-alvo"}
    )
    fake_supabase.table("responsaveis").insert.assert_called_once_with(
        {"nome": "Bia", "cod_identificacao": "COD-RESP", "user_id": "user-alvo"}
    )
