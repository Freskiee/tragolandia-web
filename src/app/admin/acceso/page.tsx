import { AuthScreen } from "@/components/admin/AuthScreen";
export default async function Login({ searchParams }: PageProps<"/admin/acceso">) {
  const { estado } = await searchParams;
  return (
    <AuthScreen
      mode="login"
      status={
        typeof estado === "string" &&
        ["local", "error", "salida", "actualizada"].includes(estado)
          ? estado
          : undefined
      }
    />
  );
}
