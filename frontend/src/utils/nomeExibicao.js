export function nomeExibicao({ nome, sobrenome, email }) {
  if (nome && sobrenome) return `${nome} ${sobrenome}`;
  if (nome) return nome;
  return email;
}
