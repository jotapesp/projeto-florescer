export default function CampoStatusViva({ value, onChange }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center gap-2 text-sm font-medium text-forest-800">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        Está tudo bem com esta árvore!
      </label>

      {value && (
        <p className="text-xs text-forest-400">
          Deixe esta caixa marcada caso a árvore continue viva.
        </p>
      )}
    </div>
  );
}
