function hoje() {
  return new Date().toISOString().slice(0, 10);
}

export default function CampoDataOpcional({ label, labelCheckbox, value, onChange }) {
  const naoInformar = !value;

  function handleCheckbox(event) {
    if (event.target.checked) {
      onChange("");
    } else {
      onChange(hoje());
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-sm text-forest-800">
        <input type="checkbox" checked={naoInformar} onChange={handleCheckbox} />
        {labelCheckbox}
      </label>

      {!naoInformar && (
        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          {label}
          <input
            type="date"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>
      )}
    </div>
  );
}
