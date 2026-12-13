// =============================================================
//  Actions — Shared: talking to people, shop doors
// =============================================================
// What happens when you check something. Keys are the `id` of an interactable in a map file.
Content.actions({
  // ---- shops (shared)
  async exit() {
    const c = await say([bySky('入口のドア。外はまだ雨が降っている。', '入口のドア。外はしずかな夜だ。', '入口のドア。外はまだ明るい。')], ['外に出る', 'もう少しいる']);
    if (c === 0) { const t = G.map.triggers[0]; goTo(t.to, t.spawn, t.face ?? 0); }
  },
});
