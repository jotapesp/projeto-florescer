export default function NomeComCodigo({ nome, codIdentificacao }) {
  return (
    <>
      {nome}
      {codIdentificacao && (
        <span className="text-xs text-forest-500"> - {codIdentificacao}</span>
      )}
    </>
  );
}
