<script lang="ts">
  import { APP_NAME } from '../lib/site';

  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  const icon = `${base}favicon.svg`;
</script>

<!-- The mark sits next to the name everywhere, so it needs no text of its own. -->
<div class="brand">
  <img src={icon} alt="" width="34" height="34" />
  <span>{APP_NAME}</span>
</div>

<style>
  .brand { display: flex; align-items: center; gap: var(--space-2); }
  img { display: block; }
  span {
    font-family: var(--font-display);
    font-size: 21px;
    font-weight: var(--weight-display);
    line-height: 1;
    letter-spacing: -0.01em;
  }
</style>
