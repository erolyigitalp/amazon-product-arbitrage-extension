chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "openAmazonUS") {
        chrome.tabs.create({ url: request.url, active: false }, function(tab) {
            console.log(`Yeni sekme açıldı (Amazon US): ${request.url}`);

            chrome.tabs.onUpdated.addListener(function checkTab(tabId, changeInfo) {
                if (tabId === tab.id && changeInfo.status === "complete") {
                    console.log("Sayfa tamamen yüklendi, varyant kontrolü başlıyor...");

                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        func: extractVariantAsins
                    }).then((results) => {
                        console.log("extractVariantAsins fonksiyonu çağrıldı!");
                        console.log("Varyant ASIN'leri çekme işlemi çalıştırıldı...");

                        let variantAsins = [];
                        if (results && results[0] && results[0].result.length > 0) {
                            variantAsins = results[0].result;
                            console.log(`Çekilen varyant ASIN'leri: ${variantAsins}`);
                        } else {
                            console.warn("Varyant ASIN bulunamadı.");
                        }

                        sendResponse({ success: true, variantAsins });

                        // **Sekmeyi kapat ve devam et**
                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                        chrome.tabs.onUpdated.removeListener(checkTab);
                    }).catch(error => {
                        console.error("executeScript hatası:", error);
                        sendResponse({ success: false, variantAsins: [] });

                        // **Hata olsa bile sekmeyi kapat**
                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                    });
                }
            });
        });
    }
    return true;
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getVariantDetails") {
        chrome.tabs.create({ url: request.url, active: false }, function(tab) {
            console.log(`Yeni sekme açıldı (Amazon US Varyant): ${request.url}`);

            chrome.tabs.onUpdated.addListener(function checkTab(tabId, changeInfo) {
                if (tabId === tab.id && changeInfo.status === "complete") {
                    console.log("Sayfa tamamen yüklendi, varyant detayları çekiliyor...");

                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        func: extractVariantDetails
                    }).then((results) => {
                        let title = results[0]?.result?.title || "Varyant Ürün";
                        let price = results[0]?.result?.price || "N/A";

                        console.log(`Çekilen detaylar: ${title} - ${price}`);
                        sendResponse({ success: true, title, price });

                        // **Sekmeyi kapat**
                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                        chrome.tabs.onUpdated.removeListener(checkTab);
                    }).catch(error => {
                        console.error("executeScript hatası:", error);
                        sendResponse({ success: false });

                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                    });
                }
            });
        });

        return true;
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "openAmazonMexico") {
        chrome.tabs.create({ url: request.url, active: false }, function (tab) {
            console.log(`Yeni sekme açıldı (Amazon Meksika): ${request.url}`);

            chrome.tabs.onUpdated.addListener(function checkTab(tabId, changeInfo) {
                if (tabId === tab.id && changeInfo.status === "complete") {
                    console.log("Amazon Meksika sayfası tamamen yüklendi, fiyat kontrolü başlıyor...");

                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        func: extractPriceFromAmazonMexico
                    }).then((results) => {
                        console.log("Amazon Meksika fiyat çekme işlemi çalıştırıldı...");

                        let price = "N/A";
                        if (results && results[0] && results[0].result) {
                            price = results[0].result;
                            console.log(`Amazon Meksika fiyatı çekildi: ${price}`);
                        } else {
                            console.warn("Amazon Meksika fiyatı bulunamadı.");
                        }

                        sendResponse({ success: true, price });

                        // **Sekmeyi kapat ve devam et**
                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);

                        chrome.tabs.onUpdated.removeListener(checkTab);
                    }).catch(error => {
                        console.error("executeScript hatası:", error);
                        sendResponse({ success: false, price: "N/A" });

                        // **Hata olsa bile sekmeyi kapat**
                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                    });
                }
            });
        });

        return true;
    }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getExchangeRate") {
        chrome.tabs.create({ url: request.url, active: false }, function (tab) {
            console.log(`Yeni sekme açıldı (Google Finance): ${request.url}`);

            chrome.tabs.onUpdated.addListener(function checkTab(tabId, changeInfo) {
                if (tabId === tab.id && changeInfo.status === "complete") {
                    console.log("Google Finance sayfası tamamen yüklendi, döviz kuru çekiliyor...");

                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        func: extractExchangeRate
                    }).then((results) => {
                        console.log("Döviz kuru çekme işlemi çalıştırıldı...");

                        let rate = "0.05"; // Varsayılan değer
                        if (results && results[0] && results[0].result) {
                            rate = results[0].result;
                            console.log(`Döviz kuru bulundu: ${rate}`);
                        } else {
                            console.warn("Döviz kuru bulunamadı, varsayılan 0.05 USD kullanılacak.");
                        }

                        sendResponse({ success: true, rate });

                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);

                        chrome.tabs.onUpdated.removeListener(checkTab);
                    }).catch(error => {
                        console.error("Döviz kuru çekme hatası:", error);
                        sendResponse({ success: false, rate: "0.05" });

                        setTimeout(() => {
                            chrome.tabs.remove(tab.id);
                        }, 2000);
                    });
                }
            });
        });

        return true;
    }
});

function extractVariantAsins() {
    console.log("extractVariantAsins fonksiyonu çalıştırıldı!");
    
    try {
        let scriptElements = document.scripts;
        console.log(`${scriptElements.length} tane <script> etiketi bulundu.`);
        
        let foundScript = null; // Doğru script elementini burada saklayacağız.

        for (let i = 0; i < scriptElements.length; i++) {
            let scriptText = scriptElements[i].innerText;

            // `colorToAsin` içeren script'i bulalım
            if (scriptText.includes('"colorToAsin":')) {
                console.log(`Doğru script etiketi bulundu! (Script #${i})`);
                foundScript = scriptText;
                break; // İlk bulduğumuz geçerli script'te duralım
            }
        }

        if (!foundScript) {
            console.warn("`colorToAsin` içeren hiçbir script etiketi bulunamadı.");
            return [];
        }

        console.log("Çekilen JSON (Ham Veri):", foundScript);

        // **`colorToAsin` içeren bölümü JSON formatında ayıkla**
        let jsonMatch = foundScript.match(/jQuery\.parseJSON\('({.*?})'\)/s);
        
        if (!jsonMatch) {
            console.warn("`jQuery.parseJSON` formatında veri bulunamadı.");
            return [];
        }

        let jsonStr = jsonMatch[1];

        // **2. Adım: JSON'u parse et**
        let jsonData = JSON.parse(jsonStr);
        
        if (!jsonData || !jsonData.colorToAsin) {
            console.warn("`colorToAsin` verisi JSON içinde bulunamadı.");
            return [];
        }

        let variantData = jsonData.colorToAsin;
        console.log("Çekilen `colorToAsin` JSON:", variantData);

        // **3. Adım: ASIN'leri çıkar**
        let variantAsins = Object.values(variantData).map(v => v.asin);
        console.log(`Bulunan varyant ASIN'leri: ${variantAsins}`);

        return variantAsins;
    } catch (error) {
        console.error("extractVariantAsins çalıştırılırken hata oluştu:", error);
        return [];
    }
}

function extractVariantDetails() {
    console.log("Varyant detayları çekiliyor...");

    let titleElement = document.querySelector("#productTitle");
    let priceElement = document.querySelector("span.a-price span.a-offscreen") || 
                       document.querySelector("span.a-price-whole");

    let title = titleElement ? titleElement.innerText.trim() : "Varyant Ürün";
    let price = priceElement ? priceElement.innerText.trim() : "N/A";

    console.log(`Varyant bilgileri alındı: ${title} - ${price}`);
    return { title, price };
}

function extractPriceFromAmazonMexico() {
    console.log("Amazon Meksika fiyatı bulunmaya çalışılıyor...");

    let priceElement = document.querySelector("span.a-price span.a-offscreen") || 
                       document.querySelector("span.a-price-whole") || 
                       document.querySelector("div#ppd span.a-price.aok-align-center span.a-offscreen");

    if (priceElement) {
        let price = priceElement.innerText.trim();
        console.log(`Bulunan fiyat: ${price}`);
        return price;
    } else {
        console.warn("Fiyat bulunamadı.");
        return "N/A";
    }
}

function extractExchangeRate() {
    console.log("Google Finance döviz kuru bulunmaya çalışılıyor...");

    let rateElement = document.querySelector("div.YMlKec.fxKbKc");

    if (rateElement) {
        let rate = rateElement.innerText.trim();
        console.log(`Döviz kuru bulundu: ${rate}`);
        return rate;
    } else {
        console.warn("Döviz kuru bulunamadı.");
        return "0.05";
    }
}
