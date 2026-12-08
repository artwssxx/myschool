"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { isCertCode } from "@/lib/lms/progress";

/** Проверка сертификата по номеру с листа. */
export default function CertCheck() {
  const t = useT();
  const { base } = useSchool();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!isCertCode(v)) return setBad(true);
    router.push(`${base}/cert/${v}`);
  };
  return (
    <form onSubmit={submit} className="card card-pad">
      <label htmlFor="cert-code" className="mb-2 block text-[14px] font-bold text-ink-2">
        {t({ ru: "Номер сертификата", uz: "Sertifikat raqami" })}
      </label>
      <div className="flex gap-2">
        <input
          id="cert-code"
          className="field min-w-0 flex-1 font-mono uppercase tracking-wider"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.slice(0, 40));
            setBad(false);
          }}
          placeholder="ALG-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          aria-invalid={bad || undefined}
          aria-describedby={bad ? "cert-code-error" : undefined}
        />
        <button className="btn btn-pri flex-none" disabled={!code.trim()}>
          <I.Search size={17} />
          {t({ ru: "Проверить", uz: "Tekshirish" })}
        </button>
      </div>
      {bad && (
        <p id="cert-code-error" className="mt-2 text-[13.5px] font-semibold text-bad" role="alert">
          {t({ ru: "Номер выглядит так: ALG-7K2M-9QX4.", uz: "Raqam shunday ko'rinishda bo'ladi: ALG-7K2M-9QX4." })}
        </p>
      )}
    </form>
  );
}
