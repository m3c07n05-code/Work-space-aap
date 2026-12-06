import { useEffect, useState } from "react";
import HoviraDashboard from "@/components/ui/glass-smart-home-dashboard";

const settings = {
  homeName: "CRD WORK HUB",
  userName: "Natee",
  glassBlur: 24,
  glassTint: 18,
  accent: "#4f7cff",
};

function usePageDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    const sync = () => setDark(html.classList.contains("dark"));
    const mo = new MutationObserver(sync);
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

export default function HoviraDemoPage(props: Partial<typeof settings> = {}) {
  const s = { ...settings, ...props };
  const dark = usePageDark();
  return (
    <div className="min-h-screen w-full">
      <HoviraDashboard
        homeName={s.homeName}
        userName={s.userName}
        glassBlur={s.glassBlur}
        glassTint={s.glassTint}
        accent={s.accent}
        theme={dark ? "dark" : "light"}
      />
    </div>
  );
}
