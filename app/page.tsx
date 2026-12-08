import Link from "next/link";
import { SCHOOLS } from "@/schools";

export default function Landing() {
  return (
    <main className="p-8">
      <h1>my.school</h1>
      {SCHOOLS.map((s) => (
        <Link key={s.slug} href={`/s/${s.slug}/app`} className="block underline">
          {s.shortName}
        </Link>
      ))}
    </main>
  );
}
