from tests.helpers import configurar_tabela


def test_criar_post_sem_imagens_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase,
        "posts",
        [{"id": 1, "autor": "admin-1", "titulo": "Novidade", "texto": "Texto da novidade"}],
    )

    res = client.post(
        "/api/posts",
        json={"titulo": "Novidade", "texto": "Texto da novidade"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    body = res.json()
    assert body["mensagem"] == "Post publicado"
    assert body["dados"] == {
        "id": 1,
        "autor": "admin-1",
        "titulo": "Novidade",
        "texto": "Texto da novidade",
    }

    payload_inserido = fake_supabase.table("posts").insert.call_args.args[0]
    assert payload_inserido == {
        "autor": "admin-1",
        "texto": "Texto da novidade",
        "titulo": "Novidade",
    }
    fake_supabase.table("img_posts").insert.assert_not_called()


def test_criar_post_com_uma_imagem(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, "posts", [{"id": 2, "titulo": "Com foto", "texto": "..."}])
    configurar_tabela(fake_supabase, "img_posts", [{"id": 1, "post_id": 2}])

    res = client.post(
        "/api/posts",
        json={"titulo": "Com foto", "texto": "...", "imagens": ["https://x/1.jpg"]},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    payload_imagens = fake_supabase.table("img_posts").insert.call_args.args[0]
    assert payload_imagens == [{"post_id": 2, "img_url": "https://x/1.jpg"}]


def test_criar_post_com_duas_imagens(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase, "posts", [{"id": 3, "titulo": "Com duas fotos", "texto": "..."}]
    )
    configurar_tabela(fake_supabase, "img_posts", [{"id": 1}, {"id": 2}])

    res = client.post(
        "/api/posts",
        json={
            "titulo": "Com duas fotos",
            "texto": "...",
            "imagens": ["https://x/1.jpg", "https://x/2.jpg"],
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    payload_imagens = fake_supabase.table("img_posts").insert.call_args.args[0]
    assert payload_imagens == [
        {"post_id": 3, "img_url": "https://x/1.jpg"},
        {"post_id": 3, "img_url": "https://x/2.jpg"},
    ]


def test_criar_post_com_mais_de_duas_imagens_usa_so_as_2_primeiras(client, fake_supabase):
    """Regressão: o backend só suporta 2 imagens por post. Antes da correção,
    o índice fixo `dados.imagens[1]` quebrava com 1 imagem só; aqui garantimos
    que 3+ imagens não quebra e usa apenas as 2 primeiras."""
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase, "posts", [{"id": 4, "titulo": "Com três fotos", "texto": "..."}]
    )
    configurar_tabela(fake_supabase, "img_posts", [{"id": 1}, {"id": 2}])

    res = client.post(
        "/api/posts",
        json={
            "titulo": "Com três fotos",
            "texto": "...",
            "imagens": ["https://x/1.jpg", "https://x/2.jpg", "https://x/3.jpg"],
        },
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    payload_imagens = fake_supabase.table("img_posts").insert.call_args.args[0]
    assert len(payload_imagens) == 2
    assert [item["img_url"] for item in payload_imagens] == [
        "https://x/1.jpg",
        "https://x/2.jpg",
    ]


def test_criar_post_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/posts",
        json={"titulo": "Não deveria", "texto": "Não deveria publicar"},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    assert "Apenas administradores" in res.json()["detail"]
    fake_supabase.table("posts").insert.assert_not_called()


def test_criar_post_sem_perfil_encontrado_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [])

    res = client.post(
        "/api/posts",
        json={"titulo": "Sem perfil", "texto": "Sem perfil"},
        headers={"x-usuario-id": "usuario-inexistente"},
    )

    assert res.status_code == 403


def test_criar_post_sem_header_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts", json={"titulo": "Sem header", "texto": "Sem header"}
    )

    assert res.status_code == 422


def test_criar_post_sem_texto_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts",
        json={"titulo": "Só título"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422


def test_criar_post_sem_titulo_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts",
        json={"texto": "Só texto"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422


def test_criar_post_nao_aceita_autor_do_cliente(client, fake_supabase):
    """Regressão de segurança: o autor sempre vem do header, nunca do body."""
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, "posts", [{"id": 5}])

    client.post(
        "/api/posts",
        json={
            "titulo": "Título",
            "texto": "Tentando se passar por outro usuário",
            "autor": "outro-usuario",
        },
        headers={"x-usuario-id": "admin-1"},
    )

    payload_inserido = fake_supabase.table("posts").insert.call_args.args[0]
    assert payload_inserido["autor"] == "admin-1"


def test_criar_post_erro_banco_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    tabela = fake_supabase.table("posts")
    tabela.execute.side_effect = Exception("conexão recusada")

    res = client.post(
        "/api/posts",
        json={"titulo": "Vai falhar", "texto": "Vai falhar"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 500
    assert "Erro ao publicar post" in res.json()["detail"]


def test_listar_posts_pagina_padrao(client, fake_supabase):
    dados = [
        {"id": 1, "titulo": "Post 1", "texto": "..."},
        {"id": 2, "titulo": "Post 2", "texto": "..."},
    ]
    configurar_tabela(fake_supabase, "posts", dados, count=2)

    res = client.get("/api/posts")

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["posts"] == dados
    assert body["total"] == 2
    assert body["pagina"] == 1
    assert body["total_paginas"] == 1
    fake_supabase.table("posts").range.assert_called_once_with(0, 4)


def test_listar_posts_pagina_2_calcula_o_intervalo_certo(client, fake_supabase):
    configurar_tabela(fake_supabase, "posts", [], count=12)

    res = client.get("/api/posts", params={"pagina": 2})

    assert res.status_code == 200
    assert res.json()["total_paginas"] == 3
    fake_supabase.table("posts").range.assert_called_once_with(5, 9)


def test_listar_posts_sem_posts_retorna_total_paginas_zero(client, fake_supabase):
    configurar_tabela(fake_supabase, "posts", [], count=0)

    res = client.get("/api/posts")

    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 0
    assert body["total_paginas"] == 0


def test_listar_posts_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("posts")
    tabela.execute.side_effect = Exception("falhou")

    res = client.get("/api/posts")

    assert res.status_code == 500
    assert "Erro ao buscar posts" in res.json()["detail"]


def test_listar_imagens_post_sucesso(client, fake_supabase):
    dados = [{"id": 1, "post_id": 7, "img_url": "https://x/1.jpg"}]
    configurar_tabela(fake_supabase, "img_posts", dados)

    res = client.get("/api/posts/7/imagens")

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "sucesso"
    assert body["imagens"] == dados
    fake_supabase.table("img_posts").eq.assert_called_once_with("post_id", 7)


def test_listar_imagens_post_erro_banco_retorna_500(client, fake_supabase):
    tabela = fake_supabase.table("img_posts")
    tabela.execute.side_effect = Exception("falhou")

    res = client.get("/api/posts/7/imagens")

    assert res.status_code == 500
    assert "Erro ao buscar imagens do post" in res.json()["detail"]


def test_apagar_post_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(fake_supabase, "posts", [{"id": 9}])

    res = client.post("/api/posts/9/apagar", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 200
    assert res.json()["status"] == "Post 9 apagado"
    fake_supabase.table("posts").delete.assert_called_once()
    fake_supabase.table("posts").eq.assert_called_once_with("id", 9)


def test_apagar_post_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post("/api/posts/9/apagar", headers={"x-usuario-id": "user-comum"})

    assert res.status_code == 403
    fake_supabase.table("posts").delete.assert_not_called()


def test_apagar_post_sem_header_retorna_422(client, fake_supabase):
    res = client.post("/api/posts/9/apagar")

    assert res.status_code == 422


def test_apagar_post_erro_banco_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    tabela = fake_supabase.table("posts")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post("/api/posts/9/apagar", headers={"x-usuario-id": "admin-1"})

    assert res.status_code == 500
    assert "Erro ao apagar post" in res.json()["detail"]


def test_editar_post_sucesso(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    configurar_tabela(
        fake_supabase, "posts", [{"id": 9, "titulo": "Editado", "texto": "Editado"}]
    )

    res = client.post(
        "/api/posts/9/editar",
        json={"titulo": "Editado", "texto": "Editado"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 200
    assert res.json()["status"] == "Post 9 editado"
    fake_supabase.table("posts").update.assert_called_once_with(
        {"texto": "Editado", "titulo": "Editado"}
    )
    fake_supabase.table("posts").eq.assert_called_once_with("id", 9)


def test_editar_post_sem_ser_admin_retorna_403(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "user"}])

    res = client.post(
        "/api/posts/9/editar",
        json={"titulo": "Não deveria", "texto": "Não deveria editar"},
        headers={"x-usuario-id": "user-comum"},
    )

    assert res.status_code == 403
    fake_supabase.table("posts").update.assert_not_called()


def test_editar_post_sem_header_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts/9/editar", json={"titulo": "Sem header", "texto": "Sem header"}
    )

    assert res.status_code == 422


def test_editar_post_sem_texto_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts/9/editar",
        json={"titulo": "Só título"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422


def test_editar_post_sem_titulo_retorna_422(client, fake_supabase):
    res = client.post(
        "/api/posts/9/editar",
        json={"texto": "Só texto"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 422


def test_editar_post_erro_banco_retorna_500(client, fake_supabase):
    configurar_tabela(fake_supabase, "perfis", [{"role": "admin"}])
    tabela = fake_supabase.table("posts")
    tabela.execute.side_effect = Exception("falhou")

    res = client.post(
        "/api/posts/9/editar",
        json={"titulo": "Vai falhar", "texto": "Vai falhar"},
        headers={"x-usuario-id": "admin-1"},
    )

    assert res.status_code == 500
    assert "Erro ao editar post" in res.json()["detail"]
