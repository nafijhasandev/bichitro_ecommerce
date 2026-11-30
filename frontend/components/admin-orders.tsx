import { money } from "@/lib/api";

export type AdminOrder = {
  transaction_id: string;
  status: string;
  created_at: string;
  customer_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postcode: string;
  total_bdt: string;
  gross_profit_bdt: string | null;
  items: { name: string; quantity: number }[];
};

export function AdminOrders({ orders }: { orders: AdminOrder[] }) {
  if (!orders.length) return <p className="admin-empty-orders">No orders yet. New orders will appear here.</p>;

  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead><tr><th>Date</th><th>Buyer</th><th>Order</th><th>Items</th><th>Status</th><th>Total</th><th>Gross profit</th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.transaction_id}>
              <td>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td>
              <td>
                <strong>{order.customer_name}</strong><br />{order.email}<br />{order.phone}
                <details><summary>Delivery address</summary>{order.address}, {order.city} {order.postcode}</details>
              </td>
              <td>{order.transaction_id}</td>
              <td>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</td>
              <td><span className={`status-pill status-${order.status}`}>{order.status.replaceAll("_", " ")}</span></td>
              <td>{money(order.total_bdt)}</td>
              <td>{order.status !== "paid" ? "—" : order.gross_profit_bdt === null ? "Cost missing" : money(order.gross_profit_bdt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
