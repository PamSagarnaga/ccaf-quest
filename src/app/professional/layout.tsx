import { ProCloudSync } from "@/components/pro/ProCloudSync";

// Everything under /professional shares this shell. It adds only the module's
// own cloud hydrate; the site bar and theme come from the root layout.
export default function ProfessionalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ProCloudSync />
      {children}
    </>
  );
}
