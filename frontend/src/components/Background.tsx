import { useEffect, useRef } from "react";

/**
 * Décor de fond façon qrdrop : mesh liquide en niveaux de gris + halo
 * lumineux qui suit le curseur.
 */
export default function Background() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;

    function onMove(e: MouseEvent) {
      glow!.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
    }

    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div className="bg-layer" aria-hidden="true">
      <div className="mesh">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
        <span className="blob blob-4" />
        <span className="blob blob-5" />
      </div>
      <div ref={glowRef} className="cursor-glow" />
    </div>
  );
}
