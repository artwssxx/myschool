import { swOptions } from "@/components/pwa/pwa-config";
import { serviceWorkerSource } from "@/components/pwa/sw-source";
import { getLang } from "@/lib/ctx";
import { getSchool } from "@/schools";

// Service worker школы. Регистрируется из PwaRegister с областью «<адрес школы>/»:
// заголовок Service-Worker-Allowed разрешает область шире папки /install/.
export async function GET(_req: Request, { params }: { params: Promise<{ school: string }> }) {
  const school = getSchool((await params).school);
  if (!school) return new Response("Not found", { status: 404 });
  const lang = await getLang();
  const version = `${(process.env.VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 8)}-${lang}`;
  return new Response(serviceWorkerSource(swOptions(school, lang, version)), {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "service-worker-allowed": "/",
      "cache-control": "no-cache",
    },
  });
}
