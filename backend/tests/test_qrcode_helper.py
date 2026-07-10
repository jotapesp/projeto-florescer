import io

from PIL import Image

from app.utils.qrcode_helper import generate_qrcode


def test_generate_qrcode_retorna_jpeg_valido():
    resultado = generate_qrcode("https://florescer.example/arvore/1")

    imagem = Image.open(io.BytesIO(resultado))
    assert imagem.format == "JPEG"


def test_generate_qrcode_retorna_imagem_rgb():
    resultado = generate_qrcode("https://florescer.example/arvore/1")

    imagem = Image.open(io.BytesIO(resultado))
    assert imagem.mode == "RGB"


def test_generate_qrcode_e_deterministico_pro_mesmo_conteudo():
    conteudo = "https://florescer.example/arvore/42"

    primeira = generate_qrcode(conteudo)
    segunda = generate_qrcode(conteudo)

    assert primeira == segunda


def test_generate_qrcode_conteudos_diferentes_geram_imagens_diferentes():
    imagem_1 = generate_qrcode("https://florescer.example/arvore/1")
    imagem_2 = generate_qrcode("https://florescer.example/arvore/2")

    assert imagem_1 != imagem_2


def test_generate_qrcode_aceita_url_longa_sem_quebrar():
    url_longa = "https://florescer.example/arvore/" + "1" * 200

    resultado = generate_qrcode(url_longa)

    imagem = Image.open(io.BytesIO(resultado))
    assert imagem.format == "JPEG"
