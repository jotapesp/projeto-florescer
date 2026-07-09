import io

from PIL import Image

from app.utils.image_helper import compress_image


def _gerar_imagem_bytes(width, height, mode="RGB", fmt="PNG"):
    buffer = io.BytesIO()
    Image.new(mode, (width, height), color=(10, 120, 60)).save(buffer, format=fmt)
    return buffer.getvalue()


def test_compress_image_retorna_jpeg_valido():
    original = _gerar_imagem_bytes(400, 300)

    comprimido = compress_image(original)

    resultado = Image.open(io.BytesIO(comprimido))
    assert resultado.format == "JPEG"


def test_compress_image_redimensiona_quando_maior_que_max_width():
    original = _gerar_imagem_bytes(2000, 1000)

    comprimido = compress_image(original, max_width=1080)

    resultado = Image.open(io.BytesIO(comprimido))
    assert resultado.width == 1080
    assert resultado.height == 540  # mantém a proporção original (2:1)


def test_compress_image_nao_amplia_imagem_menor_que_max_width():
    original = _gerar_imagem_bytes(600, 400)

    comprimido = compress_image(original, max_width=1080)

    resultado = Image.open(io.BytesIO(comprimido))
    assert resultado.width == 600
    assert resultado.height == 400


def test_compress_image_converte_rgba_para_rgb():
    original = _gerar_imagem_bytes(300, 200, mode="RGBA", fmt="PNG")

    comprimido = compress_image(original)

    resultado = Image.open(io.BytesIO(comprimido))
    assert resultado.mode == "RGB"


def test_compress_image_reduz_tamanho_do_arquivo_com_qualidade_baixa():
    original = _gerar_imagem_bytes(1600, 1200)

    comprimido = compress_image(original, quality=40)

    assert len(comprimido) < len(original)
