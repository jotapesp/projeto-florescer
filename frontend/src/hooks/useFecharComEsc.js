import { useEffect } from "react";

export function useFecharComEsc(ativo, aoFechar) {
  useEffect(() => {
    if (!ativo) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") aoFechar();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ativo, aoFechar]);
}
