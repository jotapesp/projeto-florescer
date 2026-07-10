-- Faz alterações na historico_arvore;
-- Adiciona colunas para possibilitar mais coleta de dados
CREATE TYPE stage AS ENUM ('semeadura', 'germinacao', 'estufa', 'plantio', 'pos_plantio');

ALTER TABLE historico_arvore
    ADD COLUMN altura_cm NUMERIC(6,2) DEFAULT NULL,
    ADD COLUMN registrado_por UUID REFERENCES auth.users(id) DEFAULT NULL,
    ADD COLUMN etapa stage DEFAULT NULL;