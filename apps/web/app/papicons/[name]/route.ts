import { PAPICONS } from "../../../src/lib/papicons";

// Pinned, so that an icon cannot change or disappear on its own.
const SOURCE =
  "https://raw.githubusercontent.com/PapillonApp/Papicons/ee33ded8237fe6d9ebdb9ae65cc1d013e742d6a9/icons";

// Downloaded once at build time, then served from our own address.
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => PAPICONS.map((name) => ({ name: `${name}.svg` }));

export async function GET(_: Request, { params }: RouteContext<"/papicons/[name]">) {
  const { name } = await params;
  const icon = await fetch(`${SOURCE}/${name}`);
  if (!icon.ok) throw new Error(`Papicons answered ${icon.status} for ${name}`);
  return new Response(await icon.text(), {
    headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=604800" },
  });
}
