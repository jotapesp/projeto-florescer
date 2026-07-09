-- Tabela galeria_fotos para linkar com o bucket fotos-publicas
CREATE TABLE galeria_fotos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    url_foto TEXT NOT NULL,
    legenda TEXT,
    publicado BOOLEAN NOT NULL DEFAULT false,
    cadastrado_por UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
