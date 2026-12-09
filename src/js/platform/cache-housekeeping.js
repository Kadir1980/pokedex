/* ---------------- offline cache housekeeping ---------------- */
async function pruneCache() {
  try {
    if (!FILES || !('caches' in window)) return;
    const c = await caches.open('pdx-files');
    const keep = new Set(Object.entries(FILES.f).map(([p, h]) => new URL(`${p}?v=${h}`, location.href).href));
    for (const req of await c.keys()) {
      const u = new URL(req.url);
      if (u.searchParams.has('v') && !keep.has(u.href)) await c.delete(req);
    }
  } catch (e) { /* not critical */ }
}

