"use client";

import { useRouter } from "next/navigation";
import { useSchool, useT } from "@/components/school/SchoolProvider";
import { useLib } from "../LibraryProvider";
import { deskHref } from "./common";
import { EditionForm } from "./EditionForm";

// Новое издание: после сохранения — карточка издания с инвентарными номерами.
export function NewEdition() {
  const { base } = useSchool();
  const t = useT();
  const lib = useLib();
  const router = useRouter();
  return (
    <div className="card card-pad max-w-3xl">
      <EditionForm
        submitLabel={t({ ru: "Добавить в фонд", uz: "Fondga qo'shish" })}
        onCancel={() => router.push(deskHref(base, "/books"))}
        onSave={(draft, copies) => {
          const e = lib.act.addEdition(draft, copies);
          router.push(deskHref(base, `/books/${e.id}?created=1`));
        }}
      />
    </div>
  );
}
