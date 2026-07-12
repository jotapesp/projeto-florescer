CREATE TABLE galeria_fotos_arvore (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_arvore BIGINT NOT NULL REFERENCES arvores(id) ON DELETE CASCADE,
    id_galeria_fotos BIGINT NOT NULL REFERENCES galeria_fotos(id) ON DELETE CASCADE,
    UNIQUE (id_arvore, id_galeria_fotos)
);