-- Faz alterações na historico_arvore;

ALTER TABLE historico_arvore
    ADD COLUMN data_evento DATE DEFAULT NULL;