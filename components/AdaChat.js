// Loads the Ada Messaging widget when NEXT_PUBLIC_ADA_HANDLE is set (Vercel env var). No handle = no widget.
// Based on Ada's Messaging Web SDK "module script" guide. If a demo customer is signed in, their details
// are passed as metaFields (email, customer_id, first_name, is_copper_club) so Ada can use them as variables.
// Add ?ada_test=1 to a page address to mark that visitor as a test user in Ada.
export default function AdaChat() {
  const handle = process.env.NEXT_PUBLIC_ADA_HANDLE;
  if (!handle || !/^[a-z0-9-]+$/i.test(handle)) return null;
  // Optional: only if Ada's Installation page shows a non-default cluster (e.g. "eu").
  const cluster = process.env.NEXT_PUBLIC_ADA_CLUSTER;
  const clusterOpt = cluster && /^[a-z0-9-]+$/i.test(cluster) ? `, cluster: ${JSON.stringify(cluster)}` : "";
  const code = `import { createAdaEmbedInterface } from "https://messaging-assets.ada.support/sdk.js";
let metaFields = {};
try {
  const m = document.cookie.match(/(?:^|; )ck_demo=([^;]*)/);
  if (m) metaFields = JSON.parse(decodeURIComponent(m[1]));
} catch (e) {}
// Visits with ?ada_test=1 are marked as test users (Ada testMode), e.g. automated test customers.
const testMode = new URLSearchParams(location.search).has("ada_test");
const adaEmbed = createAdaEmbedInterface();
await adaEmbed.start({ handle: ${JSON.stringify(handle)}${clusterOpt}, metaFields, testMode });`;
  return <script type="module" dangerouslySetInnerHTML={{ __html: code }} />;
}
