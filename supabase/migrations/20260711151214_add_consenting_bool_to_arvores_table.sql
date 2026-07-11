-- adiciona coluna de consentimento de uso de imagem
ALTER TABLE arvores
    ADD COLUMN consentimento_imagem BOOLEAN DEFAULT false,
    ADD COLUMN data_consentimento DATE DEFAULT NULL;