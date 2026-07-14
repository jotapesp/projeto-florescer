"""Testes de saúde/smoke: a API sobe, as rotas básicas respondem e o CORS
está configurado — sem depender do banco de dados real.
"""


def test_raiz_retorna_status_online(client):
    res = client.get("/")

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "online"
    assert body["projeto"] == "Florescer do Amanhã"


def test_health_check_retorna_healthy(client):
    res = client.get("/api/health")

    assert res.status_code == 200
    assert res.json() == {"status": "healthy"}


def test_cors_libera_origem_do_frontend(client):
    """Desde que o CORS deixou de ser `allow_origins=["*"]` (travado numa
    origem específica, via FRONTEND_URL com fallback pro dev server local),
    a origem liberada volta ecoada literalmente no header, não mais "*"."""
    res = client.options(
        "/api/arvores",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_bloqueia_origem_desconhecida(client):
    res = client.options(
        "/api/arvores",
        headers={
            "Origin": "https://site-desconhecido.example",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert "access-control-allow-origin" not in res.headers
