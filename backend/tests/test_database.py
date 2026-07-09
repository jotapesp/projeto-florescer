from supabase import Client

from app.database import novo_client_autenticacao, supabase


def test_client_administrativo_e_instancia_supabase():
    assert isinstance(supabase, Client)


def test_novo_client_autenticacao_gera_instancia_isolada():
    """Cada chamada deve criar um client novo e descartável — nunca reutilizar
    (nem retornar) o client administrativo global. Ver `supabase_shared_client_session_bug`
    no histórico: reutilizar o mesmo client para login quebrava as chamadas admin.
    """
    cliente_a = novo_client_autenticacao()
    cliente_b = novo_client_autenticacao()

    assert isinstance(cliente_a, Client)
    assert cliente_a is not cliente_b
    assert cliente_a is not supabase
