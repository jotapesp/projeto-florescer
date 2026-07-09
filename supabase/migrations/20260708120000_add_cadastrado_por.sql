-- Vincula cada árvore ao usuário (perfil) que a cadastrou
ALTER TABLE arvores
    ADD COLUMN cadastrado_por UUID REFERENCES auth.users(id);
