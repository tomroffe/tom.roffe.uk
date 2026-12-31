import { requireAdmin } from "@/lib/auth";
import { RoleEditor } from "../../cv-lists";

export default async function CvRolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  return <RoleEditor key={id} id={decodeURIComponent(id)} />;
}
