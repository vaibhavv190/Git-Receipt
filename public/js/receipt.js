export function generateReceiptData(stats) {
    // Receipt calculations will be implemented in Phase 3.
}


export function generateReceipt(receiptData) {
  const receiptId = generateReceiptId();

  const subtotal =
    receiptData.repositories.totalStars +
    receiptData.pullRequests.pullRequestsMerged +
    receiptData.commits.total;

  const tax = Math.round(subtotal * 0.18);

  const total = subtotal + tax;

  return {
    ...receiptData,

    receipt: {
      id: receiptId,
      subtotal,
      tax,
      total
    }
  };
}

function generateReceiptId() {
  return `GR-${Date.now().toString(36).toUpperCase()}`;
}
