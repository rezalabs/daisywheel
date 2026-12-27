/**
 * Grows a textarea with its text. Browsers that support `field-sizing` do it
 * in CSS (see .bullet-input); this action covers the rest.
 */
export function autosize(node: HTMLTextAreaElement, _value: string) {
  if (typeof CSS !== 'undefined' && CSS.supports?.('field-sizing', 'content')) return {};
  const fit = () => {
    node.style.height = 'auto';
    /* A hidden textarea (inactive mobile tab) measures zero. */
    if (node.scrollHeight > 0) node.style.height = `${node.scrollHeight + node.offsetHeight - node.clientHeight}px`;
  };
  let width = 0;
  const ro = new ResizeObserver(() => {
    if (node.clientWidth === width) return;
    width = node.clientWidth;
    fit();
  });
  ro.observe(node);
  fit();
  return { update: fit, destroy: () => ro.disconnect() };
}
