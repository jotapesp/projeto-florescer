import { useEffect } from "react";

export function CampoInfo({ label, valor }) {
  if (!valor) return null;

  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-forest-500">
        {label}
      </dt>
      <dd className="text-forest-900">{valor}</dd>
    </div>
  );
}

function IconeApagar() {
  return (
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
        d="M4 7h16M9 7V4h6v3m-8 0 1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"
      />
    </svg>
  );
}

export default function PainelEvento({
  titulo,
  onClose,
  onEditar,
  onApagar,
  children,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-900">{titulo}</h2>
          <div className="flex items-center gap-1">
            {onEditar && (
              <button
                onClick={onEditar}
                title="Editar"
                aria-label="Editar"
                className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-forest-100 hover:text-forest-900"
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
                    d="m16.5 3.5 4 4L7 21H3v-4L16.5 3.5Z"
                  />
                </svg>
              </button>
            )}
            {onApagar && (
              <button
                onClick={onApagar}
                title="Apagar"
                aria-label="Apagar"
                className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-red-100 hover:text-red-700"
              >
                <IconeApagar />
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Fechar"
              className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-forest-100 hover:text-forest-900"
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
                  d="M6 18 18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        <dl className="flex flex-col gap-3 text-sm">{children}</dl>
      </div>
    </div>
  );
}
