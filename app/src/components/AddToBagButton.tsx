import { useCart } from "@/context/CartContext";
export default function AddToBagButton({
  productId,
  quantity = 1,
  className,
}: {
  productId: string;
  quantity?: number;
  className?: string;
}) {
  const { add, available, pending, loading } = useCart(),
    stock = available(productId);
  return (
    <button
      type="button"
      className={className}
      disabled={
        loading ||
        pending ||
        stock === 0 ||
        (stock !== null && quantity > stock)
      }
      aria-busy={pending}
      onClick={() => void add(productId, quantity)}
    >
      {loading
        ? "Checking availability…"
        : pending
          ? "Adding…"
          : stock === 0
            ? "Currently unavailable"
            : stock !== null && quantity > stock
              ? "Choose fewer items"
              : "Add to bag"}
      <span aria-hidden="true"> ↗</span>
    </button>
  );
}
