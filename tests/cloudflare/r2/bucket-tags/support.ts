import { api } from "../bucket/support.ts";

const TAGS = "/accounts/{account_id}/tags";

export interface Tagged {
  type: string;
  id: string;
  name: string;
  tags: Record<string, string>;
  etag: string;
  tags_updated_at?: string;
}

export const empty = (id: string) => ({
  type: "r2_bucket",
  id,
  name: "",
  tags: {},
  etag: "v1:RBNvo1WzZ4oRRq0W9-hkng",
});

export async function getTags(resource_id: string) {
  const answer = await api<Tagged>(`GET ${TAGS}`, {
    query: { resource_id, resource_type: "r2_bucket" },
  });
  return answer.result;
}

export function putTags(body: Record<string, unknown>, ifMatch?: string) {
  return api<Tagged>(`PUT ${TAGS}`, { header: { "If-Match": ifMatch }, body });
}

export async function setTags(
  resource_id: string,
  tags: unknown,
  ifMatch?: string,
) {
  return (
    await putTags({ resource_type: "r2_bucket", resource_id, tags }, ifMatch)
  ).result;
}

export function deleteTags(resource_id: string, ifMatch?: string) {
  return api(`DELETE ${TAGS}`, {
    header: { "If-Match": ifMatch },
    query: { resource_id, resource_type: "r2_bucket" },
  });
}

export async function tagged(query: Record<string, string>) {
  return (await api<Tagged[]>(`GET ${TAGS}/resources`, { query })).result;
}
