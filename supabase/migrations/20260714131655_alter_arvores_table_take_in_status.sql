-- adiciona coluna para a tabela árvores (acompanhar se
-- viva ou morta)

ALTER TABLE arvores
    ADD COLUMN status_viva BOOLEAN DEFAULT true;