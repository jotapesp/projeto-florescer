"""Utilitários compartilhados pelos testes do backend."""

from types import SimpleNamespace
from unittest.mock import MagicMock

CHAIN_METHODS = ("select", "insert", "update", "eq", "order")


def chain_mock(execute_return=None):
    """Cria um mock de query builder do supabase-py.

    Qualquer combinação/ordem de .select()/.insert()/.update()/.eq()/.order()
    retorna o próprio mock, e .execute() retorna `execute_return` (ou uma
    resposta vazia por padrão). Isso cobre todas as cadeias usadas em
    app/main.py sem precisar reimplementar o query builder real.
    """
    mock = MagicMock()
    for method_name in CHAIN_METHODS:
        getattr(mock, method_name).return_value = mock
    mock.execute.return_value = execute_return or resultado([])
    return mock


def resultado(data):
    """Simula o objeto de resposta do supabase-py (`.data`)."""
    return SimpleNamespace(data=data)


def configurar_tabela(supabase_mock, nome_tabela, data):
    """Atalho para pré-configurar o retorno de `.execute()` de uma tabela."""
    supabase_mock.table(nome_tabela).execute.return_value = resultado(data)
    return supabase_mock.table(nome_tabela)
