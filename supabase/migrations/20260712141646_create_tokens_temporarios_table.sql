-- cria tabela de tokens temporários

CREATE TABLE tokens_temporarios (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_uuid UUID NOT NULL DEFAULT gen_random_uuid(),
    chave_verificacao VARCHAR(16) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE responsaveis
    ADD COLUMN id_token BIGINT DEFAULT NULL REFERENCES tokens_temporarios(id) ON DELETE SET NULL;

-- cria suporte para pg_Cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- agendar limpeza
SELECT cron.schedule(
    'limpar-tokens-expirados',
    '*/5 * * * *',             -- Expressão cron (A cada 5 minutos)
    $$ DELETE FROM tokens_temporarios WHERE expires_at < NOW(); $$
);