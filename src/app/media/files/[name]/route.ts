import { file } from "@/lib/site/file";
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  return file((await params).name);
}
