-- Tabela principal da árvore
CREATE TABLE arvores (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    especie VARCHAR(255) NOT NULL,
    nome_crianca VARCHAR(255) NOT NULL,
    escola VARCHAR(255) NOT NULL,
    comunidade VARCHAR(255),
    data_plantio DATE NOT NULL DEFAULT CURRENT_DATE,
    url_foto_inicial TEXT, -- Foto do dia do plantio
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela para a Linha do Tempo / Histórico de cuidados e crescimento
CREATE TABLE historico_arvore (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    arvore_id BIGINT REFERENCES arvores(id) ON DELETE CASCADE,
    url_foto TEXT, -- Foto da evolução
    comentario TEXT, -- Ex: "A muda já está com 40cm e primeiras folhas"
    data_atualizacao TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);