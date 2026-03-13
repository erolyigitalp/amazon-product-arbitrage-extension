document.addEventListener("DOMContentLoaded", function() {
    document.getElementById("checkProducts").addEventListener("click", function() {
        console.log("Tarama butona basılınca başlatıldı!");
        chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, { action: "extractProducts" }, function(response) {
                if (response && response.started) {
                    console.log("Tarama başlatıldı.");
                }
            });
        });
    });
});

// CSV formatına çevirme fonksiyonu (Meksika fiyatları eklendi)
function convertToCSV(products) {
    const headers = ["ASIN", "Title", "Price (USD)", "Ürün No", "Varyant No"];
    const rows = products.map(p => [p.asin, `"${p.title}"`, p.price_us, p.urun_no, p.varyant_no]);

    let csvContent = "data:text/csv;charset=utf-8," 
                     + headers.join(",") + "\n" 
                     + rows.map(e => e.join(",")).join("\n");

    return encodeURI(csvContent);
}


// JSON formatına çevirme fonksiyonu (Meksika fiyatları eklendi)
function convertToJSON(products) {
    return "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(products, null, 2));
}



// CSV indirme işlemi
document.getElementById("downloadCsv").addEventListener("click", () => {
    chrome.storage.local.get("scannedProducts", (data) => {
        if (data.scannedProducts && data.scannedProducts.length > 0) {
            const csvContent = convertToCSV(data.scannedProducts);
            const link = document.createElement("a");
            link.setAttribute("href", csvContent);
            link.setAttribute("download", "amazon_products.csv");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            alert("No products found to download.");
        }
    });
});

// JSON indirme işlemi
document.getElementById("downloadJson").addEventListener("click", () => {
    chrome.storage.local.get("scannedProducts", (data) => {
        if (data.scannedProducts && data.scannedProducts.length > 0) {
            const jsonContent = convertToJSON(data.scannedProducts);
            const link = document.createElement("a");
            link.setAttribute("href", jsonContent);
            link.setAttribute("download", "amazon_products.json");
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            alert("No products found to download.");
        }
    });
});

// Amazon US ve Amazon Meksika fiyatlarını göstermek için güncelleme
chrome.storage.local.get("scannedProducts", (data) => {
    if (data.scannedProducts && data.scannedProducts.length > 0) {
        let productList = document.getElementById("productList");
        productList.innerHTML = ""; // Önce listeyi temizle

        data.scannedProducts.forEach(product => {
            let listItem = document.createElement("li");
            listItem.innerText = `${product.title} - US: ${product.price_us} | MX: ${product.price_mx}`;
            productList.appendChild(listItem);
        });
    } else {
        console.log("Listelenecek ürün bulunamadı.");
    }
});
