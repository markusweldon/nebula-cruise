import { useEffect } from "react";

interface Props {
  message: string;
  onDone: () => void;
}

export function Toast({ message, onDone }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, 3800);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <div
      role="status"
      className="fixed left-1/2 top-[calc(env(safe-area-inset-top)+16px)] z-[60] -translate-x-1/2 rounded-full border border-white/15 bg-black/70 px-5 py-2.5 text-sm text-white shadow-2xl backdrop-blur-xl"
    >
      {message}
    </div>
  );
}
