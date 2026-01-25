# nutriscan
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nutri Scan</title>
    <script src="https://cdn.jsdelivr.net/npm/@zxing/library@latest"></script>
    <style>
        body { font-family: sans-serif; text-align: center; background: #f4f4f4; margin: 0; padding: 20px; }
        #scanner { width: 100%; max-width: 400px; border: 5px solid #2ecc71; border-radius: 10px; }
        .result { margin-top: 20px; padding: 15px; background: white; border-radius: 10px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
        button { background: #2ecc71; color: white; border: none; padding: 15px 30px; font-size: 18px; border-radius: 5px; cursor: pointer; }
    </style>
</head>
<body>
    <h1>Nutri Scan 🍏</h1>
    <video id="scanner"></video>
    <div id="result-container" class="result" style="display:none;">
        <h2 id="product-name">Produit</h2>
        <p id="nutriscore">Analyse en cours...</p>
    </div>
    <br>
    <button onclick="startScan()">Lancer le Scan</button>

    <script>
        const codeReader = new ZXing.BrowserBarcodeReader();
        function startScan() {
            codeReader.decodeFromVideoDevice(null, 'scanner', (result, err) => {
                if (result) {
                    document.getElementById('result-container').style.display = 'block';
                    fetch(`https://world.openfoodfacts.org/api/v0/product/${result.text}.json`)
                        .then(res => res.json())
                        .then(data => {
                            if(data.product) {
                                document.getElementById('product-name').innerText = data.product.product_name;
                                document.getElementById('nutriscore').innerText = "Nutri-Score : " + (data.product.nutrition_grades || "Inconnu").toUpperCase();
                            } else {
                                document.getElementById('product-name').innerText = "Produit non trouvé";
                            }
                        });
                }
            });
        }
    </script>
</body>
</html>
