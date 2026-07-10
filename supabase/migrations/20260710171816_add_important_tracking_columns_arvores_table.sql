-- Faz alterações na tabela árvores
-- Adiciona colunas para a tabela arvores seguindo o plano de execução
-- Derruba a regra NOT NULL da data_plantio para permitir cadastrar arvores em semeadura
ALTER TABLE arvores
    ADD COLUMN nome_cientifico TEXT DEFAULT NULL,
    ADD COLUMN turma TEXT DEFAULT NULL,
    ADD COLUMN local_destino TEXT DEFAULT NULL,
    ADD COLUMN data_semeadura DATE DEFAULT NULL,
    ADD COLUMN latitude DOUBLE PRECISION DEFAULT NULL,
    ADD COLUMN longitude DOUBLE PRECISION DEFAULT NULL;

ALTER TABLE arvores 
ALTER COLUMN data_plantio DROP NOT NULL;