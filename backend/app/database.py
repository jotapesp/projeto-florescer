import os
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

url: str = os.getenv("SUPABASE_URL")
key: str = os.getenv("SUPABASE_KEY")
pub_key: str = os.getenv("SUPABASE_PUB_KEY")

if not url or not key:
    raise ValueError("Missing SUPABASE_URL or SUPABASE_KEY")

if not pub_key:
    raise ValueError("Missing SUPABASE_PUB_KEY")

# Client administrativo (secret key): usado para operações que exigem
# privilégios de service role (cadastro de árvores, admin.create_user, etc.).
# Nunca deve autenticar um usuário final (sign_in_with_password), pois o SDK
# guarda a sessão ativa dentro da própria instância do client — logar aqui
# substituiria a secret key pela sessão do usuário para todas as requisições
# seguintes que reusam este client.
supabase: Client = create_client(url, key)


def novo_client_autenticacao() -> Client:
    """Cria um client descartável (chave pública) para autenticar um login.

    Cada chamada gera uma instância nova para que a sessão de um usuário
    logando não vaze para outras requisições concorrentes nem para o
    client administrativo acima.
    """
    return create_client(url, pub_key)