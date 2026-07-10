import CampoDataOpcional from "./CampoDataOpcional";

const OPCOES_LOCAL_DESTINO = [
  "Praça pública",
  "Espaço urbano",
  "Área de interesse ambiental",
];

export default function CamposArvoreExtras({ valores, onChange }) {
  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Nome científico (opcional)
        <input
          value={valores.nome_cientifico}
          onChange={(e) => onChange("nome_cientifico", e.target.value)}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Turma (opcional)
        <input
          value={valores.turma}
          onChange={(e) => onChange("turma", e.target.value)}
          placeholder="Ex: Pré I A - matutino"
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Local de destino (opcional)
        <select
          value={valores.local_destino}
          onChange={(e) => onChange("local_destino", e.target.value)}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
        >
          <option value="">Selecione...</option>
          {OPCOES_LOCAL_DESTINO.map((opcao) => (
            <option key={opcao} value={opcao}>
              {opcao}
            </option>
          ))}
        </select>
      </label>

      <CampoDataOpcional
        label="Data de semeadura"
        labelCheckbox="Não informar a data de semeadura agora"
        value={valores.data_semeadura}
        onChange={(valor) => onChange("data_semeadura", valor)}
      />

      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value={valores.data_plantio}
        onChange={(valor) => onChange("data_plantio", valor)}
      />
    </div>
  );
}
