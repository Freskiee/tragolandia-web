import { AuthScreen } from "@/components/admin/AuthScreen";
export default async function Recover({ searchParams }: PageProps<"/admin/recuperar">) {
  const { estado } = await searchParams;
  return (
    <AuthScreen
      mode={estado === "enviado" ? "sent" : "recover"}
      status={estado === "invalido" ? estado : undefined}
    />
  );
}
