export default function Loading({ texto = "Carregando..." }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-forest-600">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-forest-200 border-t-forest-600" />
      <p className="text-sm">{texto}</p>
    </div>
  );
}
