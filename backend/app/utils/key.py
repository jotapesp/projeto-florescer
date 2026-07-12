import secrets

def random_key():

    return secrets.token_hex(8)