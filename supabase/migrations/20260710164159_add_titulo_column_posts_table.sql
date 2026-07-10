-- Adiciona o título para os posts do blog
ALTER TABLE posts
    ADD COLUMN titulo TEXT DEFAULT NULL;
