import { serializeStructuredData } from "@/lib/seo";

/** Facts about the page for search engines. */
export function StructuredData({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }} />;
}
