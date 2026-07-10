-- Vincula cada árvore a um QRCODE
ALTER TABLE arvores
    ADD COLUMN url_qrcode TEXT DEFAULT NULL;