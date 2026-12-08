import { useParams } from "react-router-dom";

export default function TransactionDetailsPage() {
  const { id } = useParams();

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800">جزئیات تراکنش</h2>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
        <p className="text-slate-500">شناسه تراکنش:</p>

        <p className="mt-2 text-xl font-bold text-indigo-600">{id}</p>
      </div>
    </div>
  );
}
