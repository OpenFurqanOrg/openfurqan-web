/** Scrolls a list's own box, not the page, so it starts at its selected item. No row is cut in half. */
export function scrollListToActive(list: HTMLElement | null) {
  const active = list?.querySelector<HTMLElement>(".active");
  if (!list || !active) return;
  const box = list.getBoundingClientRect();
  const item = active.getBoundingClientRect();
  if (item.top >= box.top && item.bottom <= box.bottom) return;
  list.scrollTo({ top: list.scrollTop + item.top - box.top, behavior: "instant" });
}
