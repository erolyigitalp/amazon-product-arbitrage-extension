let isScanning = false;

chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
    if (request.action === "extractProducts" && !isScanning) {
        isScanning = true; // Tarama başlıyor
        console.log("Tarama başlatıldı...");
        chrome.storage.local.get("scannedProducts", (data) => {
            let previousProducts = data.scannedProducts || [];
            console.log("Önceki taranan ürünler geri yüklendi:", previousProducts);
        
            setTimeout(() => {
                startScraping();
            }, 1500);
        });
                sendResponse({ started: true });
    }
    return true;
});

async function startScraping() {
    console.log("Ürünler taranıyor...");

    let products = extractProducts();

    if (!products.length) {
        console.warn("Urün bulunamadı, sayfa yapısı değişmiş olabilir.");
        return;
    }

    // **Ana ürünlere urun_no ve varyant_no ata**
    products.forEach((product, index) => {
        product.urun_no = index;
        product.varyant_no = 0;
    });

    console.log("Ana ürünlere numara atandı:", products);

    // **Varyantları kontrol edip yeni ASIN'leri ekleyelim**
    let allProducts = await checkVariantsAndAddProducts(products);

    console.log("Varyant kontrolü tamamlandı, toplam ürün sayısı:", allProducts.length);

    chrome.storage.local.get("scannedProducts", (data) => {
        let previousProducts = data.scannedProducts || [];
        let updatedProducts = [...previousProducts, ...allProducts];

        chrome.storage.local.set({ scannedProducts: updatedProducts }, () => {
            console.log(`Ürünler güncellendi! Toplam: ${updatedProducts.length} ürün kaydedildi.`);
        });
    });
}


function goToNextPage() {
    let nextPageButton = document.querySelector("a.s-pagination-next");

    if (nextPageButton && !nextPageButton.classList.contains("s-pagination-disabled")) {
        console.log("Sonraki sayfaya geçiliyor...");
        nextPageButton.scrollIntoView();
        
        setTimeout(() => {
            nextPageButton.click();
            console.log("Sonraki sayfaya tıklandı!");

            let maxAttempts = 20;
            let attempt = 0;
            let checkInterval = setInterval(() => {
                attempt++;
                let productElements = document.querySelectorAll("div.s-main-slot div.s-result-item[data-asin]");

                if (productElements.length > 0) {
                    console.log("Yeni sayfa tamamen yüklendi, tarama başlatılıyor...");
                    clearInterval(checkInterval);
                    startScraping();
                } else if (attempt >= maxAttempts) {
                    console.warn("Sayfa yüklenmedi, işlemi sonlandırıyorum...");
                    clearInterval(checkInterval);
                }
            }, 1000);
        }, 2000);
    } else {
        console.log("Tüm sayfalar tarandı!");
        isScanning = false;
    }
}

function waitForPageLoad() {
    let targetNode = document.querySelector("div.s-main-slot");
    if (targetNode) {
        console.log("Sayfa değişti, yüklenmesi bekleniyor...");
        const observer = new MutationObserver((mutations, obs) => {
            let productElements = document.querySelectorAll("div.s-main-slot div.s-result-item[data-asin]");
            
            if (productElements.length > 0) {
                console.log("Yeni sayfa yüklendi, tekrar tarama başlatılıyor...");
                obs.disconnect();

                setTimeout(() => {
                    startScraping();
                }, 2000);
            }
        });

        observer.observe(targetNode, { childList: true, subtree: true });
    }
}

function extractProducts() {
    let products = [];
    let productElements = document.querySelectorAll("div.s-main-slot div.s-result-item[data-asin]");

    if (productElements.length === 0) {
        productElements = document.querySelectorAll("div.s-main-slot div[data-asin]:not([data-asin=''])");
    }

    productElements.forEach(item => {
        let titleElement = item.querySelector("h2 a span") || 
                           item.querySelector(".a-size-medium.a-color-base.a-text-normal") || 
                           item.querySelector("h2 a") || 
                           item.querySelector("div.a-section.a-spacing-none h2");

        let priceElement = item.querySelector("span.a-price span.a-offscreen") || 
                           item.querySelector("span.a-price-whole") || 
                           Array.from(item.querySelectorAll("span.a-color-base"))
                                .find(span => /\$\d+(\.\d{2})?/.test(span.innerText));

        let asin = item.getAttribute("data-asin");

        console.log("İşlenen ürün:", { asin, titleElement, priceElement });

        if (titleElement && asin) {
            let title = titleElement.innerText.trim();
            let price = priceElement ? priceElement.innerText.trim() || "N/A" : "N/A";

            products.push({ asin, title, price_us: price });
        }
    });

    return products;
}

async function getMexicoPrice(asin) {
    return new Promise((resolve) => {
        let url = `https://www.amazon.com.mx/dp/${asin}`;
        console.log(`Amazon Meksika fiyatı için yeni sekme açılıyor: ${url}`);

        chrome.runtime.sendMessage({ action: "openAmazonMexico", url }, (response) => {
            if (chrome.runtime.lastError) {
                console.error(`Mesaj hatası: ${chrome.runtime.lastError.message}`);
                resolve("N/A");
                return;
            }

            if (response && response.success && response.price) {
                console.log(`Amazon Meksika fiyatı bulundu: ${response.price}`);
                resolve(response.price);
            } else {
                console.warn(`Amazon Meksika'da fiyat bulunamadı: ${asin}`);
                resolve("N/A");
            }
        });

        // **Eğer 5 saniye içinde yanıt gelmezse tekrar dene**
        setTimeout(() => {
            resolve("N/A");
        }, 5000);
    });
}


// Ürünleri taradıktan sonra Amazon Meksika fiyatlarını da ekle
async function addMexicoPricesToProducts(newProducts, fullProductList) {
    for (let product of newProducts) {
        if (product.asin) {
            console.log(`Amazon Meksika fiyatı çekiliyor: ${product.asin}`);
            product.price_mx = await getMexicoPrice(product.asin);
            console.log(`Meksika fiyatı bulundu: ${product.price_mx}`);
        } else {
            product.price_mx = "N/A";
        }
    }

    await convertMexicoPricesToUSD(fullProductList);
}

async function checkVariantsAndAddProducts(products) {
    let allVariants = [];
    let finalProductList = [];

    for (let product of products) {
        let url = `https://www.amazon.com/dp/${product.asin}`;
        console.log(`Amazon US varyant kontrolü yapılıyor: ${url}`);

        await new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: "openAmazonUS", url }, async (response) => {
                if (response && response.success && response.variantAsins.length > 0) {
                    let variantIndex = 1; // Varyantlar 1'den başlayacak

                    for (let variantAsin of response.variantAsins) {
                        // **Ana ürünü varyant olarak eklememek için kontrol**
                        if (variantAsin === product.asin) {
                            console.log(`Ana ürün (${variantAsin}) varyant olarak bulundu, atlanıyor...`);
                            continue;
                        }

                        if (!allVariants.some(p => p.asin === variantAsin)) {
                            console.log(`Yeni varyant bulundu: ${variantAsin}, detaylar alınıyor...`);

                            let variantDetails = await getVariantDetails(variantAsin);
                            if (variantDetails) {
                                if (variantDetails.price && variantDetails.price !== "N/A") {
                                    let variantProduct = {
                                        asin: variantAsin,
                                        title: variantDetails.title,
                                        price_us: variantDetails.price,
                                        urun_no: product.urun_no,
                                        varyant_no: variantIndex 
                                    };
                                
                                    console.log(`Varyant eklendi: ${JSON.stringify(variantProduct)}`);
                                    allVariants.push(variantProduct);
                                    variantIndex++;
                                } else {
                                    console.warn(`${variantAsin} varyantının ABD fiyatı yok, listeye eklenmedi.`);
                                }
                                
                            }
                        }
                    }
                }

                // **Ana ürünü listeye ekleyelim (varyant_no = 0)**
                if (product.price_us && product.price_us !== "N/A") {
                    let mainProduct = {
                        asin: product.asin,
                        title: product.title,
                        price_us: product.price_us,
                        urun_no: product.urun_no,
                        varyant_no: 0
                    };
                
                    if (!finalProductList.some(p => p.asin === mainProduct.asin)) {
                        finalProductList.push(mainProduct);
                    }
                } else {
                    console.warn(`Ana ürün (${product.asin}) ABD'de bulunmuyor, atlanıyor.`);
                }
                

                resolve();
            });
        });
    }

    let updatedProducts = [...finalProductList, ...allVariants];

    chrome.storage.local.get("scannedProducts", (data) => {
        let previousProducts = data.scannedProducts || [];

        // **Yinelenen ürünleri filtrele**
        let newProducts = updatedProducts.filter(p => 
            !previousProducts.some(existing => existing.asin === p.asin)
        );

        let finalList = [...previousProducts, ...newProducts];

        chrome.storage.local.set({ scannedProducts: finalList }, async () => {
            console.log(`Ürünler başarıyla kaydedildi! Toplam: ${finalList.length} ürün.`);
            console.log("Güncellenmiş ürün listesi:", finalList);

            // **Tüm işlemler bittikten sonra Meksika fiyatlarını almaya başla**
            console.log("Meksika fiyat kontrolü başlatılıyor...");
            await addMexicoPricesToProducts(newProducts, finalList);
            setTimeout(() => {
                goToNextPage();
            }, 2000);            
        });
    });

    return updatedProducts;
}

async function getVariantDetails(asin) {
    return new Promise((resolve) => {
        let url = `https://www.amazon.com/dp/${asin}`;
        console.log(`Varyant detayları için Amazon US sayfası açılıyor: ${url}`);

        chrome.runtime.sendMessage({ action: "getVariantDetails", url }, (response) => {
            if (response && response.success) {
                console.log(`Varyant detayları alındı: ${response.title} - ${response.price}`);
                resolve({ title: response.title, price: response.price });
            } else {
                console.warn(`Varyant detayları alınamadı: ${asin}`);
                resolve({ title: "Varyant Ürün", price: "N/A" });
            }
        });
    });
}

async function getExchangeRate() {
    return new Promise((resolve) => {
        let url = "https://www.google.com/finance/quote/MXN-USD?sa=X&sqi=2&ved=2ahUKEwigtYW__faLAxXMFlkFHS7DExMQmY0JegQIJhAu";
        console.log(`Döviz kuru için Google Finance açılıyor: ${url}`);

        chrome.runtime.sendMessage({ action: "getExchangeRate", url }, (response) => {
            if (response && response.success && response.rate) {
                let exchangeRate = parseFloat(response.rate.replace(",", "."));
                console.log(`Döviz kuru çekildi: 1 MXN = ${exchangeRate} USD`);
                resolve(exchangeRate);
            } else {
                console.warn("Döviz kuru çekilemedi, varsayılan 0.05 USD kullanılacak.");
                resolve(0.05);  // Varsayılan bir değer kullan
            }
        });

        // **5 saniye içinde yanıt gelmezse varsayılan değeri döndür**
        setTimeout(() => {
            resolve(0.05);
        }, 5000);
    });
}

async function convertMexicoPricesToUSD(products) {
    console.log("Döviz kuru alınıyor...");
    let exchangeRate = await getExchangeRate();

    console.log(`1 MXN = ${exchangeRate} USD olarak güncellendi.`);
    console.log("Meksika fiyatları Amerikan dolarına çevriliyor...");

    products.forEach(product => {
        if (product.price_mx && product.price_mx !== "N/A") {
            let priceMXN = parseFloat(product.price_mx.replace(/[^0-9.]/g, ""));
            if (!isNaN(priceMXN)) {
                product.price_mx_to_usd = (priceMXN * exchangeRate).toFixed(2);
            } else {
                product.price_mx_to_usd = "N/A";
            }
        } else {
            product.price_mx_to_usd = "N/A";
        }
    });

    console.log("Meksika fiyatları dönüştürüldü:", products);

    chrome.storage.local.set({ scannedProducts: products }, () => {
        console.log(`Güncellenmiş ürün listesi kaydedildi!`);
    });
}