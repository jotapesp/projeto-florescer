from PIL import Image
import io

def compress_image(image_bytes: bytes, max_width: int = 1080, quality: int = 80) -> bytes:
    """
    Recebe os bytes de uma imagem, reduz o tamanho se for maior que max_width
    e aplica compressão para reduzir o peso do arquivo.
    """

    img = Image.open(io.BytesIO(image_bytes))

    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")

    width, height = img.size
    if width > max_width:
        ratio = max_width / float(width)
        new_height = int(float(height) * float(ratio))
        img = img.resize((max_width, new_height), Image.Resampling.LANCZOS)

    output_buffer = io.BytesIO()
    img.save(output_buffer, format="JPEG", quality=quality, optimize=True)

    return output_buffer.getvalue()