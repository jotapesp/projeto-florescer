export default function FileInput({
  id,
  label,
  value,
  onChange,
  required = false,
  accept = "image/*",
  mostrarRotulo = true,
}) {
  return (
    <div className="flex flex-col gap-1 text-sm font-medium text-forest-800">
      {mostrarRotulo && <span>{label}</span>}

      <label
        htmlFor={id}
        className="flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-forest-600 px-4 py-2 font-semibold text-white transition hover:bg-forest-500"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 16V4m0 0 4 4m-4-4-4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"
          />
        </svg>
        Escolher foto
      </label>

      <input
        id={id}
        type="file"
        accept={accept}
        required={required}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        className="sr-only"
      />

      {value && <span className="text-xs text-forest-600">{value.name}</span>}
    </div>
  );
}
