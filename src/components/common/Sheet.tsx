import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { useVisualViewport } from "../../hooks/useVisualViewport";

export default function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { height, offsetTop } = useVisualViewport();

  // Lock the page in place while the sheet is open. Without this, iOS
  // auto-scrolls the page to reveal a focused input above the keyboard,
  // which shifts the layout viewport out from under our fixed overlay
  // (visualViewport.offsetTop alone doesn't fully compensate for it).
  useEffect(() => {
    const scrollY = window.scrollY;
    const { body } = document;
    const prev = { position: body.style.position, top: body.style.top, width: body.style.width };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    return () => {
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.width = prev.width;
      window.scrollTo(0, scrollY);
    };
  }, []);

  return (
    <div
      className="fixed inset-x-0 z-40 flex flex-col justify-end bg-black/50"
      style={{ top: offsetTop, height }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="overflow-y-auto rounded-t-2xl border-t border-black/10 bg-white px-5 pb-8 pt-4 safe-bottom"
        style={{ maxHeight: height * 0.88 }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base uppercase tracking-wide text-dark-green">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-ink/50 active:bg-black/5"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
