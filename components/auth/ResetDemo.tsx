"use client";

import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { resetDemo } from "@/lib/demo-store";

/** Стирает все демо-правки школы в этом браузере. */
export default function ResetDemo() {
  const { school } = useSchool();
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={() => {
        resetDemo(school.slug);
        setDone(true);
      }}
    >
      {done ? <I.Check size={18} /> : <I.Repeat size={18} />}
      {done ? t({ ru: "Демо сброшено", uz: "Demo tiklandi" }) : t({ ru: "Сбросить мои демо-правки", uz: "Demo o'zgarishlarini tiklash" })}
    </button>
  );
}
