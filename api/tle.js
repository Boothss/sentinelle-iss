// Proxy TLE ISS (CelesTrak) pour SENTINELLE — ISS.
// Évite tout souci CORS et met en cache 2 h côté CDN Vercel.
// Ne renvoie que les 3 lignes de l'ISS (ZARYA), NORAD 25544.
export default async function handler(req, res) {
  try {
    const upstream = await fetch(
      "https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle",
      { headers: { "user-agent": "SENTINELLE-ISS/1.0 (PWA personnelle)" } }
    );
    if (!upstream.ok) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "CelesTrak HTTP " + upstream.status });
    }
    const text = await upstream.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let out = null;
    for (let i = 0; i < lines.length - 1; i++) {
      if (lines[i].startsWith("1 25544") && lines[i + 1].startsWith("2 25544")) {
        out = "ISS (ZARYA)\n" + lines[i] + "\n" + lines[i + 1] + "\n";
        break;
      }
    }
    if (!out) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ error: "ISS introuvable dans le flux CelesTrak" });
    }
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    // Cache CDN 2 h, revalidation en arrière-plan pendant 1 h de plus.
    res.setHeader("Cache-Control", "public, s-maxage=7200, stale-while-revalidate=3600");
    return res.status(200).send(out);
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "TLE indisponible" });
  }
}
