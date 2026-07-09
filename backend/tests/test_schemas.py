import pytest
from pydantic import ValidationError

from app.schemas.users import LoginSchema, NovoUsuarioSchema


def test_novo_usuario_role_padrao_e_user():
    schema = NovoUsuarioSchema(email="a@b.com", password="123456")
    assert schema.role == "user"


def test_novo_usuario_aceita_role_admin():
    schema = NovoUsuarioSchema(email="a@b.com", password="123456", role="admin")
    assert schema.role == "admin"


def test_novo_usuario_email_invalido_levanta_erro():
    with pytest.raises(ValidationError):
        NovoUsuarioSchema(email="nao-e-um-email", password="123456")


def test_novo_usuario_exige_password():
    with pytest.raises(ValidationError):
        NovoUsuarioSchema(email="a@b.com")


def test_login_schema_valido():
    schema = LoginSchema(email="a@b.com", password="123456")
    assert schema.email == "a@b.com"
    assert schema.password == "123456"


def test_login_schema_exige_password():
    with pytest.raises(ValidationError):
        LoginSchema(email="a@b.com")


def test_login_schema_exige_email_valido():
    with pytest.raises(ValidationError):
        LoginSchema(email="nao-e-um-email", password="123456")
