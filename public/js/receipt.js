
export function generateReceipt(receiptData) {
  const receiptId = generateReceiptId();

  return {
    ...receiptData,

    receipt: {
      id: receiptId,
      generatedAt: new Date().toISOString()
    }
  };
}

function generateReceiptId() {
  return `GR-${Date.now().toString(36).toUpperCase()}`;
}
