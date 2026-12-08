import ReportForm from "./ReportForm";

export const metadata = { title: "Report an animal — Project EL" };

export default function ReportPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-8">
      <ReportForm />
    </div>
  );
}
