import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductCardGrid, { type ProductCardItem } from "./ProductCardGrid";

vi.mock("@/components/Wishlist", () => ({
  WishlistButton: ({ productId, productName }: { productId: number; productName: string }) => (
    <button type="button" data-product-id={productId} aria-label={`${productName} 찜하기`} />
  ),
}));

afterEach(cleanup);

describe("ProductCardGrid", () => {
  it("renders empty state when there are no products", () => {
    render(<ProductCardGrid products={[]} />);
    expect(screen.getByText("상품이 없습니다.")).toBeInTheDocument();
  });

  it("renders discount rate, original price, rating, review count, shipping badges, brand, and sibling wishlist button", () => {
    const item: ProductCardItem = {
      id: 42,
      name: "프리미엄 원두 1kg",
      price: 18000,
      listPrice: 25000,
      stockQuantity: 10,
      thumbnailUrl: "https://image.posselect.com/beans.png",
      ratingAvg: 4.8,
      reviewCount: 123,
      shippingBadge: "최적 배송",
      freeShipping: true,
      brand: "포스셀렉트 로스터스",
    };

    const { container } = render(<ProductCardGrid products={[item]} />);

    const link = screen.getByRole("link", { name: /프리미엄 원두 1kg/ });
    expect(link).toHaveAttribute("href", "https://product.posselect.com/products/42");

    // 25000 -> 18000 = 28% 할인
    expect(screen.getByText("28%")).toBeInTheDocument();
    expect(screen.getByText("25,000원")).toBeInTheDocument();
    expect(screen.getByText("18,000원")).toBeInTheDocument();
    expect(screen.getByText("4.8")).toBeInTheDocument();
    expect(screen.getByText("리뷰 123")).toBeInTheDocument();
    expect(screen.getByText("최적 배송")).toBeInTheDocument();
    expect(screen.getByText("무료배송")).toBeInTheDocument();
    expect(screen.getByText("포스셀렉트 로스터스")).toBeInTheDocument();

    // Wishlist button must remain a sibling of <a> (valid HTML, no nested interactive elements)
    const wishBtn = screen.getByRole("button", { name: "프리미엄 원두 1kg 찜하기" });
    expect(link.contains(wishBtn)).toBe(false);
    expect(container.querySelector(".product-card-wrap")?.contains(wishBtn)).toBe(true);
  });

  it("hides discount when listPrice <= price and hides rating/review when reviewCount is 0", () => {
    const item: ProductCardItem = {
      id: 43,
      name: "기본 머그컵",
      price: 10000,
      listPrice: 10000,
      stockQuantity: 3,
      thumbnailUrl: null,
      ratingAvg: 5,
      reviewCount: 0,
      shippingBadge: null,
      freeShipping: false,
      brand: null,
    };

    render(<ProductCardGrid products={[item]} />);

    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
    expect(screen.queryByText("5.0")).not.toBeInTheDocument();
    expect(screen.queryByText(/리뷰/)).not.toBeInTheDocument();
    expect(screen.queryByText("무료배송")).not.toBeInTheDocument();
    expect(screen.getByText("이미지 없음")).toBeInTheDocument();
  });

  it("hides discount when rounding produces 0% even if listPrice > price", () => {
    const item: ProductCardItem = {
      id: 44,
      name: "미세 할인 상품",
      price: 9990,
      listPrice: 10000,
      stockQuantity: 2,
      thumbnailUrl: null,
    };

    render(<ProductCardGrid products={[item]} />);

    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.queryByText("10,000원")).not.toBeInTheDocument();
    expect(screen.getByText("9,990원")).toBeInTheDocument();
  });

  it("shows sold-out badge and hides shipping badges when stock is 0", () => {
    const item: ProductCardItem = {
      id: 45,
      name: "품절 상품",
      price: 5000,
      stockQuantity: 0,
      thumbnailUrl: null,
      shippingBadge: "최적 배송",
      freeShipping: true,
    };

    render(<ProductCardGrid products={[item]} />);

    expect(screen.getByText("품절")).toBeInTheDocument();
    expect(screen.queryByText("최적 배송")).not.toBeInTheDocument();
    expect(screen.queryByText("무료배송")).not.toBeInTheDocument();
  });
});
