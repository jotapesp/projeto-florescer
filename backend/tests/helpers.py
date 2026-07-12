"""Utilitários compartilhados pelos testes do backend."""

from types import SimpleNamespace
from unittest.mock import MagicMock

CHAIN_METHODS = (
    "select",
    "insert",
    "update",
    "delete",
    "eq",
    "filter",
    "in_",
    "order",
    "range",
)


def chain_mock(execute_return=None):
    """Cria um mock de query builder do supabase-py.

    Qualquer combinação/ordem de .select()/.insert()/.update()/.delete()/
    .eq()/.filter()/.in_()/.order()/.range() retorna o próprio mock, e .execute() retorna
    `execute_return` (ou uma resposta vazia por padrão). Isso cobre todas as
    cadeias usadas em app/main.py sem precisar reimplementar o query builder
    real.
    """
    mock = MagicMock()
    for method_name in CHAIN_METHODS:
        getattr(mock, method_name).return_value = mock
    mock.execute.return_value = execute_return or resultado([])
    return mock


def resultado(data, count=None):
    """Simula o objeto de resposta do supabase-py (`.data`, opcionalmente `.count`)."""
    return SimpleNamespace(data=data, count=count)


def configurar_tabela(supabase_mock, nome_tabela, data, count=None):
    """Atalho para pré-configurar o retorno de `.execute()` de uma tabela."""
    supabase_mock.table(nome_tabela).execute.return_value = resultado(data, count=count)
    return supabase_mock.table(nome_tabela)
