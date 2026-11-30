import { useLanguage } from "../../context/LanguageContext";

export default function DashboardPage() {
  const { t } = useLanguage();

  return (
    <div className="flex h-screen items-center justify-center">
      <h1 className="text-3xl font-bold">{t.admin.dashboard.title}</h1>
    </div>
  );
}
