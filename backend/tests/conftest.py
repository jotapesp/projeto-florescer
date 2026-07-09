import io
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient
from PIL import Image

import app.main as main_module
from app.main import app
from tests.helpers import chain_mock


@pytest.fixture
def fake_supabase(monkeypatch):
    """Substitui o client Supabase administrativo (secret key) usado por
    app.main por mocks configuráveis por teste, sem tocar rede/banco real.
    """
    supabase = MagicMock()
    tabelas = {}

    def table_side_effect(nome):
        if nome not in tabelas:
            tabelas[nome] = chain_mock()
        return tabelas[nome]

    supabase.table.side_effect = table_side_effect

    storage_mock = MagicMock()
    storage_mock.from_.return_value = storage_mock
    storage_mock.get_public_url.return_value = (
        "https://fake.supabase.co/storage/v1/object/public/fotos-arvores/fake.jpg"
    )
    supabase.storage = storage_mock

    monkeypatch.setattr(main_module, "supabase", supabase)
    return supabase


@pytest.fixture
def fake_client_login(monkeypatch):
    """Substitui a fábrica `novo_client_autenticacao` por um client fake,
    isolado do client administrativo — guarda a correção do bug em que o
    login sobrescrevia a sessão do client global (ver test_auth.py).
    """
    login_client = MagicMock()
    monkeypatch.setattr(main_module, "novo_client_autenticacao", lambda: login_client)
    return login_client


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def foto_teste():
    """Bytes de uma imagem JPEG real e pequena, para simular upload de foto."""

    def _gerar(width=2000, height=1000, mode="RGB", fmt="JPEG"):
        buffer = io.BytesIO()
        Image.new(mode, (width, height), color=(34, 139, 34)).save(buffer, format=fmt)
        return buffer.getvalue()

    return _gerar
