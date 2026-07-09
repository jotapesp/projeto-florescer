export default function IconButton({
  icon,
  label,
  onClick,
  active = false,
  showPlus = true,
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`flex items-center justify-center gap-1 rounded-lg px-4 py-3 font-semibold transition ${
        active
          ? "bg-forest-700 text-white"
          : "bg-forest-100 text-forest-700 hover:bg-forest-200"
      }`}
    >
      {showPlus && <span className="text-lg leading-none">+</span>}
      {icon}
    </button>
  );
}
