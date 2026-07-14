-- adiciona coluna para a manter a ultima foto como capa
-- do card da árvore

ALTER TABLE arvores
    ADD COLUMN url_ultima_foto TEXT;

UPDATE arvores
    SET url_ultima_foto = url_foto_inicial;