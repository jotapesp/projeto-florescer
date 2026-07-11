-- cria tabelas monitores e responsaveis. Adiciona colunas na tabela árvores para preencher
-- lacunas do que já se mantem dado nas planilhas
CREATE TYPE cond_inicial AS ENUM ('semeada_pelo_aluno', 'adotada_no_tubete', 'adotada_na_germinacao', 'adotada_na_muda');

CREATE TABLE monitores (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    cod_identificacao TEXT,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE responsaveis (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    cod_identificacao TEXT,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE arvores
    ADD COLUMN id_aluno TEXT DEFAULT NULL,
    ADD COLUMN id_comunidade TEXT DEFAULT NULL,
    ADD COLUMN id_escola TEXT DEFAULT NULL,
    ADD COLUMN condicao_inicial cond_inicial DEFAULT NULL,
    ADD COLUMN id_monitor BIGINT REFERENCES monitores(id) DEFAULT NULL,
    ADD COLUMN id_responsavel_legal BIGINT REFERENCES responsaveis(id) DEFAULT NULL;