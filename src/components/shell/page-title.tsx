export function PageTitle({ title, children }: { title: string; children: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  );
}
