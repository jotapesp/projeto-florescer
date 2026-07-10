import io
import qrcode


def generate_qrcode(content: str):

    qr = qrcode.QRCode(version=1, box_size=10, border=4)
    qr.add_data(content)
    qr.make(fit=True)
    imagem_qr = qr.make_image(fill_color="black", back_color="white").convert('RGB')

    buffer = io.BytesIO()
    imagem_qr.save(buffer, format="JPEG")

    qr_bytes = buffer.getvalue()

    return qr_bytes