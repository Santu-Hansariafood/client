import api from "../apiClient/apiClient";

export const addSaudaVendorCode = async (pdfData) => {
  const {
    vendorCodeBuyerId,
    vendorCodeGroupId,
    vendorCodeSellerId,
    vendorCodeSellerCompany,
  } = pdfData;
  if (!vendorCodeBuyerId || !vendorCodeSellerId) {
    return { ...pdfData, vendorCode: "Not Available" };
  }

  try {
    const params = {
      buyer: vendorCodeBuyerId,
      seller: vendorCodeSellerId,
      ...(vendorCodeGroupId ? { group: vendorCodeGroupId } : {}),
      page: 1,
      limit: 1,
    };
    let vendorCode = "";
    if (vendorCodeSellerCompany) {
      const response = await api.get("/vendor-company-codes", {
        params: { ...params, sellerCompany: vendorCodeSellerCompany },
      });
      vendorCode = String(response.data?.data?.[0]?.vendorCode || "").trim();
    }

    if (!vendorCode) {
      const legacyResponse = await api.get("/vendor-codes", { params });
      vendorCode = String(
        legacyResponse.data?.data?.[0]?.vendorCode || "",
      ).trim();
    }

    return {
      ...pdfData,
      vendorCode: vendorCode || "Not Available",
    };
  } catch {
    return { ...pdfData, vendorCode: "Not Available" };
  }
};
