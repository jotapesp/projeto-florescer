-- Seed: dados da "PLANILHA IDENTIFICAÇÃO DOS TUBETES" (semeadura de 30/06/2026)
-- Fonte: extras/planilhas/PLANILHA IDENTIFICAÇÃO DOS TUBETES.xlsx - Identificações .csv
--
-- NÃO é uma migration — rode manualmente quando quiser popular o banco:
--   psql "$DATABASE_URL" -f supabase/seed_planilha_tubetes.sql
-- ou cole o conteúdo no SQL Editor do painel do Supabase.
--
-- Antes de rodar, edite os dois valores marcados com <<< EDITE no bloco cfg.
--
-- O script é idempotente: rodar mais de uma vez não duplica dados
-- (monitores são guardados pelo nome, árvores pelo código id_aluno).
--
-- Decisões tomadas na importação (2026-07-12):
--   * 1 linha da planilha = 1 árvore, com códigos id_aluno (AB), id_escola (EB)
--     e id_comunidade (CB) derivados do número da linha.
--   * Só as linhas 1–27 entram (as demais não têm nome de criança, que é NOT NULL).
--   * A linha 41 da planilha tem códigos duplicados (erro de digitação) — fora.
--   * Os códigos FB (FAMILIARES) não têm coluna em arvores — deixados de fora.
--   * id_monitor aponta para o monitor do lado ESCOLA; os nomes do lado
--     COMUNIDADE ficam cadastrados em monitores, mas sem vínculo (arvores só
--     tem um FK de monitor).
--   * turma e condicao_inicial ficam NULL — a planilha só traz esses valores
--     como legenda lateral, não por linha.
--   * "HeitorHenrique" (linha 26) normalizado para "Heitor Henrique".

BEGIN;

-- 1) Monitores citados na planilha (colunas ESCOLA e COMUNIDADE)
INSERT INTO monitores (nome)
SELECT v.nome
FROM (VALUES
    ('Milton'), ('Claudete'), ('Edileuza'), ('Mayanne'), ('Marcos'),
    ('Ethiana'), ('Marinalva'),
    ('Glaciely'), ('Neiva'), ('Eliane'), ('Gracielly')
) AS v(nome)
WHERE NOT EXISTS (SELECT 1 FROM monitores m WHERE m.nome = v.nome);

-- 2) Árvores das linhas 1–27
WITH cfg AS (
    SELECT
        'A definir'::text            AS especie,        -- <<< EDITE: espécie da muda
        'EDITE_NOME_DA_ESCOLA'::text AS escola,         -- <<< EDITE: nome da escola
        DATE '2026-06-30'            AS data_semeadura  -- do código FS30062026
),
linhas (n, nome_crianca, monitor_escola) AS (
    VALUES
        ( 1, 'Heitor Vitalino',     'Milton'),
        ( 2, 'Emanuelly Freitas',   'Claudete'),
        ( 3, 'Railson',             'Edileuza'),
        ( 4, 'Ana Luisa dos Santos','Mayanne'),
        ( 5, 'Gael Levi',           'Marcos'),
        ( 6, 'Bryan',               'Milton'),
        ( 7, 'Valentina',           'Ethiana'),
        ( 8, 'Matheus Henrique',    'Claudete'),
        ( 9, 'Arthur Pereira',      'Edileuza'),
        (10, 'Jennifer Santos',     'Marinalva'),
        (11, 'Pedro Ernesto',       NULL),
        (12, 'Louise',              NULL),
        (13, 'Dmitry',              NULL),
        (14, 'Launany',             NULL),
        (15, 'Anthony',             NULL),
        (16, 'Rafael',              NULL),
        (17, 'Eloá',                NULL),
        (18, 'Arthur Pereira',      NULL),
        (19, 'Erick',               NULL),
        (20, 'Isabelly',            NULL),
        (21, 'Gael',                NULL),
        (22, 'Izaias',              NULL),
        (23, 'Miguel Silva',        NULL),
        (24, 'Maria',               NULL),
        (25, 'Miguel Darci',        NULL),
        (26, 'Heitor Henrique',     NULL),
        (27, 'Sofia',               NULL)
)
INSERT INTO arvores (especie, nome_crianca, escola, data_semeadura,
                     id_aluno, id_escola, id_comunidade, id_monitor)
SELECT
    cfg.especie,
    l.nome_crianca,
    cfg.escola,
    cfg.data_semeadura,
    'FS30062026.' || lpad(l.n::text, 5, '0') || 'AB',
    'FS30062026.' || lpad(l.n::text, 5, '0') || 'EB',
    'FS30062026.' || lpad(l.n::text, 5, '0') || 'CB',
    m.id
FROM linhas l
CROSS JOIN cfg
LEFT JOIN LATERAL (
    SELECT id FROM monitores
    WHERE nome = l.monitor_escola
    ORDER BY id
    LIMIT 1
) m ON true
WHERE NOT EXISTS (
    SELECT 1 FROM arvores a
    WHERE a.id_aluno = 'FS30062026.' || lpad(l.n::text, 5, '0') || 'AB'
);

COMMIT;
